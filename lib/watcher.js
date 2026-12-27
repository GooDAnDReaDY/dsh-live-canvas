import { logger } from './logger.js';
// dsh-live-canvas: real-time workspace file watcher and explorer for auto-syncing live preview on code edits.
import fs from 'node:fs';
import path from 'node:path';
import { autoDetectType } from './transpiler.js';
import { sanitizePath, resolveSafePath } from './security.js';

const PREVIEWABLE_EXTS = new Set(['.html', '.htm', '.jsx', '.tsx', '.svg', '.mermaid', '.mmd', '.md', '.vue', '.css']);
const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.worktrees', '.agents', '.dsh', '.next', '.cache', '.system_generated', 'target', '.vscode', '.idea']);

export class WorkspaceWatcher {
  constructor(store, eventHub, options = {}) {
    this.store = store;
    this.eventHub = eventHub;
    this.enableFileWatcher = options.enableFileWatcher !== false;
    const rawRoots = options.workspaceRoots || [options.workspaceDir || process.cwd()];
    this.workspaceRoots = (Array.isArray(rawRoots) ? rawRoots : [rawRoots]).filter(Boolean).map(r => path.resolve(r));
    if (this.workspaceRoots.length === 0) {
      this.workspaceRoots.push(process.cwd());
    }
    this.workspaceDir = this.workspaceRoots[0];
    this.debounceMs = options.debounceMs || 150;
    this.watchers = new Map(); // canvasId -> { watcher, filePath, absPath, clearTimer }
    this.filesCacheTtlMs = options.filesCacheTtlMs || 3000;
    this.filesCache = new Map();
  }

  invalidateFilesCache() {
    this.filesCache.clear();
  }

  listWorkspaceFiles(subDir = '', maxDepth = 5, maxFiles = 500) {
    const cacheKey = `${subDir}::${maxDepth}::${maxFiles}`;
    const cached = this.filesCache.get(cacheKey);
    const now = Date.now();
    if (cached && (now - cached.timestamp) < this.filesCacheTtlMs) {
      return cached.files;
    }

    const results = [];
    const base = this.workspaceDir;

    function walk(currentDir, currentRel, depth) {
      if (depth > maxDepth || results.length >= maxFiles) return;
      let entries = [];
      try {
        entries = fs.readdirSync(currentDir, { withFileTypes: true });
      } catch (err) {
        /* intentional: unreadable directory skipped */
        return;
      }

      for (const entry of entries) {
        if (results.length >= maxFiles) break;
        if (entry.name.startsWith('.') && entry.name !== '.') {
          if (IGNORED_DIRS.has(entry.name)) continue;
        }
        if (IGNORED_DIRS.has(entry.name)) continue;

        const fullPath = path.join(currentDir, entry.name);
        const relPath = currentRel ? path.join(currentRel, entry.name).replace(/\\/g, '/') : entry.name;

        if (entry.isDirectory()) {
          walk(fullPath, relPath, depth + 1);
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase();
          if (PREVIEWABLE_EXTS.has(ext)) {
            try {
              const stat = fs.statSync(fullPath);
              results.push({
                path: relPath,
                name: entry.name,
                ext,
                size: stat.size,
                mtime: stat.mtime.toISOString(),
                type: autoDetectType('', relPath)
              });
            } catch (err) { if (err) { /* best-effort */ }
              /* intentional: inaccessible file stat skipped */
            }
          }
        }
      }
    }

    try {
      const targetDir = subDir ? resolveSafePath(subDir, this.workspaceRoots) : base;
      walk(targetDir, subDir.replace(/\\/g, '/'), 0);
    } catch (err) {
      logger.warn('[WorkspaceWatcher] Error listing workspace files:', err);
    }

    const sorted = results.sort((a, b) => new Date(b.mtime).getTime() - new Date(a.mtime).getTime());
    this.filesCache.set(cacheKey, { timestamp: now, files: sorted });
    return sorted;
  }

  openWorkspaceFile(relativePath) {
    if (!relativePath) throw new Error('relativePath is required');
    const absPath = resolveSafePath(relativePath, this.workspaceRoots);
    if (!fs.existsSync(absPath)) {
      const err = new Error(`File not found: ${relativePath}`);
      err.code = 'ENOENT';
      err.targetPath = relativePath;
      err.allowedRoots = this.workspaceRoots;
      throw err;
    }

    const content = fs.readFileSync(absPath, 'utf8');
    const compType = autoDetectType(content, relativePath);
    const title = path.basename(relativePath);

    // Look for existing session with same filePath or create new
    let session = this.store.listSessions().find(s => s.filePath === relativePath || s.filePath === absPath);
    if (!session) {
      session = this.store.createOrUpdateSession({
        title,
        content,
        filePath: relativePath,
        componentType: compType
      });
    } else {
      session = this.store.createOrUpdateSession({
        id: session.id,
        title,
        content,
        filePath: relativePath,
        componentType: compType
      });
    }

    if (this.enableFileWatcher !== false) {
      this.watchFile(session.id, relativePath);
    }
    this.eventHub.broadcast('update', {
      canvasId: session.id,
      filePath: relativePath,
      updatedAt: session.updatedAt,
      source: 'open_file'
    });

    return session;
  }

  watchFile(canvasId, relativePath) {
    if (this.enableFileWatcher === false) return false;
    if (!canvasId || !relativePath) return false;
    this.unwatch(canvasId);

    let absPath;
    try {
      absPath = resolveSafePath(relativePath, this.workspaceRoots);
    } catch (err) {
      logger.warn('[WorkspaceWatcher] Cannot watch file outside roots:', relativePath, err.message);
      this.eventHub.broadcast('watcher_error', {
        canvasId,
        filePath: relativePath,
        error: `Cannot watch file outside allowed roots: ${err.message}`
      });
      return false;
    }

    if (!fs.existsSync(absPath)) return false;

    let debounceTimer = null;
    const onChange = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        try {
          if (fs.existsSync(absPath)) {
            const content = fs.readFileSync(absPath, 'utf8');
            const compType = autoDetectType(content, relativePath);
            const session = this.store.createOrUpdateSession({
              id: canvasId,
              content,
              filePath: relativePath,
              componentType: compType
            });
            this.eventHub.broadcast('update', {
              canvasId: session.id,
              filePath: relativePath,
              updatedAt: session.updatedAt,
              source: 'file_watcher'
            });
          }
        } catch (err) {
          logger.warn('[WorkspaceWatcher] Error updating session on file change:', err);
        }
      }, this.debounceMs);
    };

    let currentWatcher = null;
    const onFileEvent = (eventType) => {
      this.invalidateFilesCache();
      if (eventType === 'rename') {
        setTimeout(() => {
          if (!this.watchers.has(canvasId)) return;
          if (fs.existsSync(absPath)) {
            try {
              if (currentWatcher) currentWatcher.close();
            } catch (err) { if (err) { /* best-effort */ }
              /* intentional: closing replaced watcher handle */
            }
            try {
              currentWatcher = fs.watch(absPath, onFileEvent);
              const rec = this.watchers.get(canvasId);
              if (rec) rec.watcher = currentWatcher;
            } catch (err) {
              logger.warn(`[WorkspaceWatcher] Failed to re-attach watch on ${absPath}:`, err);
              this.eventHub.broadcast('watcher_error', {
                canvasId,
                filePath: relativePath,
                error: `Watcher failed to re-attach: ${err.message}`
              });
            }
          }
        }, 50);
      }
      onChange();
    };

    try {
      currentWatcher = fs.watch(absPath, onFileEvent);
      this.watchers.set(canvasId, {
        watcher: currentWatcher,
        filePath: relativePath,
        absPath,
        clearTimer: () => { if (debounceTimer) clearTimeout(debounceTimer); }
      });
      return true;
    } catch (err) {
      logger.warn(`[WorkspaceWatcher] Failed to start watcher on ${absPath}:`, err);
      this.eventHub.broadcast('watcher_error', {
        canvasId,
        filePath: relativePath,
        error: `Watcher startup failed: ${err.message}`
      });
      return false;
    }
  }

  unwatch(canvasId) {
    if (this.watchers.has(canvasId)) {
      const entry = this.watchers.get(canvasId);
      entry.clearTimer();
      try {
        entry.watcher.close();
      } catch (err) { if (err) { /* best-effort */ }
        /* intentional: closing already released watcher handle */
      }
      this.watchers.delete(canvasId);
      return true;
    }
    return false;
  }

  getWatchStatus(canvasId = null) {
    if (canvasId) {
      const entry = this.watchers.get(canvasId);
      return entry ? { active: true, canvasId, filePath: entry.filePath } : { active: false, canvasId };
    }
    const list = [];
    for (const [cId, entry] of this.watchers.entries()) {
      list.push({ canvasId: cId, filePath: entry.filePath });
    }
    return { count: list.length, watchers: list };
  }

  updateConfig(newOptions = {}) {
    if (newOptions.enableFileWatcher !== undefined) {
      this.enableFileWatcher = newOptions.enableFileWatcher !== false;
      if (!this.enableFileWatcher) {
        this.closeAll();
      }
    }
    if (newOptions.workspaceRoots || newOptions.workspaceDir) {
      const rawRoots = newOptions.workspaceRoots || [newOptions.workspaceDir || process.cwd()];
      this.workspaceRoots = (Array.isArray(rawRoots) ? rawRoots : [rawRoots]).filter(Boolean).map(r => path.resolve(r));
      if (this.workspaceRoots.length === 0) {
        this.workspaceRoots.push(process.cwd());
      }
      this.workspaceDir = this.workspaceRoots[0];
      this.filesCache.clear();
    }
    if (typeof newOptions.debounceMs === "number") {
      this.debounceMs = newOptions.debounceMs;
    }
  }

  closeAll() {
    for (const [cId] of this.watchers.entries()) {
      this.unwatch(cId);
    }
  }
}
