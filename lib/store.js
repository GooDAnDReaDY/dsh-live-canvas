// dsh-live-canvas: in-memory store for active preview sessions, DOM click inspections, telemetry logs, visual annotations, component galleries, props controls, version snapshots, and mock data.
import crypto from 'node:crypto';
import { autoDetectType } from './transpiler.js';

import path from 'node:path';
import fs from 'node:fs';

export class PreviewStore {
  constructor(options = {}) {
    this.maxSessions = options.maxSessions || 50;
    this.persistencePath = options.persistencePath || null;
    this.defaultViewport = options.defaultViewport || 'responsive';
    this.workspaceRoots = Array.isArray(options.workspaceRoots) && options.workspaceRoots.length > 0
      ? options.workspaceRoots.map(r => path.resolve(r))
      : null;
    this.sessions = new Map();
    this.inspections = new Map();
    this.logs = new Map();
    this.annotations = new Map();
    this.snapshots = new Map();
    this.lastInspection = null;
    this._saveTimer = null;
    this._loadFromDisk();
  }

  updateConfig(newOptions = {}) {
    if (typeof newOptions.maxSessions === "number" && newOptions.maxSessions > 0) {
      this.maxSessions = newOptions.maxSessions;
      while (this.sessions.size > this.maxSessions) {
        const oldestKey = this.sessions.keys().next().value;
        if (!oldestKey) break;
        this.sessions.delete(oldestKey);
        this.inspections.delete(oldestKey);
        this.logs.delete(oldestKey);
        this.annotations.delete(oldestKey);
      }
    }
    if (typeof newOptions.defaultViewport === "string") {
      this.defaultViewport = newOptions.defaultViewport;
    }
    if (newOptions.workspaceRoots !== undefined) {
      this.workspaceRoots = Array.isArray(newOptions.workspaceRoots) && newOptions.workspaceRoots.length > 0
        ? newOptions.workspaceRoots.map(r => path.resolve(r))
        : null;
    }
  }

  isPathAllowed(targetPath) {
    if (!this.workspaceRoots || this.workspaceRoots.length === 0) return true;
    if (!targetPath || typeof targetPath !== 'string') return false;
    try {
      if (path.isAbsolute(targetPath)) {
        const resolved = path.resolve(targetPath);
        const real = fs.existsSync(resolved) ? fs.realpathSync(resolved) : resolved;
        return this.workspaceRoots.some(root => {
          const realRoot = fs.existsSync(root) ? fs.realpathSync(root) : root;
          return real === realRoot || real.startsWith(realRoot + path.sep);
        });
      }
      return this.workspaceRoots.some(root => {
        const candidate = path.resolve(root, targetPath);
        const realRoot = fs.existsSync(root) ? fs.realpathSync(root) : root;
        const real = fs.existsSync(candidate) ? fs.realpathSync(candidate) : candidate;
        return real === realRoot || real.startsWith(realRoot + path.sep);
      });
    } catch {
      return false;
    }
  }

  resolveFilePath(targetPath) {
    if (!targetPath || typeof targetPath !== 'string') return null;
    if (path.isAbsolute(targetPath)) {
      if (fs.existsSync(targetPath) && this.isPathAllowed(targetPath)) {
        return targetPath;
      }
      return null;
    }
    const roots = (this.workspaceRoots && this.workspaceRoots.length > 0)
      ? this.workspaceRoots
      : [process.cwd()];
    for (const root of roots) {
      const candidate = path.resolve(root, targetPath);
      if (fs.existsSync(candidate) && this.isPathAllowed(candidate)) {
        return candidate;
      }
    }
    return null;
  }

  _loadFromDisk() {
    if (!this.persistencePath) return;
    try {
      if (fs.existsSync(this.persistencePath)) {
        const raw = fs.readFileSync(this.persistencePath, 'utf8');
        const data = JSON.parse(raw);
        if (Array.isArray(data.sessions)) {
          for (const s of data.sessions) {
            if (!s || !s.id) continue;
            // Discard session if its bound filePath has been deleted from disk or outside workspace roots (#123, #164, #175)
            if (s.filePath) {
              const resolved = this.resolveFilePath(s.filePath);
              if (!resolved) {
                continue;
              }
            }
            if (s.filePath && fs.existsSync(s.filePath)) {
              try {
                const live = fs.readFileSync(s.filePath, 'utf8');
                if (live) s.content = live;
              } catch (err) { if (err) { /* best-effort */ }
                /* ignoreOptionalFailure: keep saved session content */
              }
            }
            this.sessions.set(s.id, s);
            if (this.sessions.size > this.maxSessions) {
              const oldestKey = this.sessions.keys().next().value;
              if (oldestKey) this.sessions.delete(oldestKey);
            }
          }
        }
        if (Array.isArray(data.snapshots)) {
          for (const [id, list] of data.snapshots) {
            if (id && Array.isArray(list)) this.snapshots.set(id, list);
          }
        }
      }
    } catch (err) { if (err) { /* best-effort */ } /* ignoreOptionalFailure: bestEffort fallback */ }
  }

  flush() {
    if (!this.persistencePath) return;
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    try {
      const dir = path.dirname(this.persistencePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

      const maxPersistenceBytes = 10 * 1024 * 1024;
      let sessionValues = Array.from(this.sessions.values());
      let snapshotEntries = Array.from(this.snapshots.entries());

      let payload = JSON.stringify({
        updatedAt: new Date().toISOString(),
        sessions: sessionValues,
        snapshots: snapshotEntries
      }, null, 2);

      if (Buffer.byteLength(payload, 'utf8') > maxPersistenceBytes) {
        for (const entry of snapshotEntries) {
          if (Array.isArray(entry[1]) && entry[1].length > 5) {
            entry[1].length = 5;
          }
        }
        payload = JSON.stringify({
          updatedAt: new Date().toISOString(),
          sessions: sessionValues,
          snapshots: snapshotEntries
        }, null, 2);
      }

      fs.writeFileSync(this.persistencePath, payload, 'utf8');
    } catch (err) { if (err) { /* best-effort */ } /* ignoreOptionalFailure: bestEffort fallback */ }
  }

  _scheduleSave() {
    if (!this.persistencePath) return;
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      this.flush();
    }, 500);
  }

  createSession(data = {}) {
    return this.createOrUpdateSession(data);
  }

  createOrUpdateSession(data = {}) {
    const id = data.id || data.canvasId || `canvas-${crypto.randomBytes(6).toString('hex')}`;
    const existing = this.sessions.get(id);

    // Save previous version as snapshot if content changed
    if (existing && existing.content && typeof data.content === 'string' && data.content !== existing.content) {
      if (!this.snapshots.has(id)) {
        this.snapshots.set(id, []);
      }
      const snaps = this.snapshots.get(id);
      snaps.unshift({
        id: `snap-${crypto.randomBytes(4).toString('hex')}`,
        canvasId: id,
        title: existing.title,
        content: existing.content,
        componentType: existing.componentType,
        controlValues: existing.controlValues || {},
        timestamp: existing.updatedAt || new Date().toISOString()
      });
      if (snaps.length > 20) snaps.pop(); // keep last 20
    }

    const initialControls = data.controls || existing?.controls || null;
    let initialValues = { ...(existing?.controlValues || {}), ...(data.controlValues || {}) };

    if (initialControls && Object.keys(initialValues).length === 0) {
      for (const [key, ctrl] of Object.entries(initialControls)) {
        if (ctrl && ctrl.default !== undefined) {
          initialValues[key] = ctrl.default;
        }
      }
    }

    let rawContent = typeof data.content === 'string' ? data.content : (existing?.content || '');
    const maxContentBytes = 5 * 1024 * 1024;
    if (Buffer.byteLength(rawContent, 'utf8') > maxContentBytes) {
      const buf = Buffer.from(rawContent, 'utf8');
      rawContent = buf.subarray(0, maxContentBytes).toString('utf8');
    }
    let rawFilePath = data.filePath !== undefined ? data.filePath : (existing?.filePath || null);
    if (rawFilePath && !this.isPathAllowed(rawFilePath)) {
      rawFilePath = null;
    }

    const session = {
      id,
      title: data.title || existing?.title || 'Live Preview',
      content: rawContent,
      componentType: data.componentType || existing?.componentType || autoDetectType(rawContent, rawFilePath || ''),
      viewport: data.viewport || existing?.viewport || this.defaultViewport || 'responsive',
      theme: data.theme || existing?.theme || 'dark',
      filePath: rawFilePath,
      variants: Array.isArray(data.variants) ? data.variants : (existing?.variants || null),
      controls: initialControls,
      controlValues: initialValues,
      mockData: data.mockData || existing?.mockData || null,
      customCss: data.customCss !== undefined ? data.customCss : (existing?.customCss || ''),
      customJs: data.customJs !== undefined ? data.customJs : (existing?.customJs || ''),
      updatedAt: new Date().toISOString(),
      createdAt: existing?.createdAt || new Date().toISOString()
    };

    // LRU eviction
    if (!existing && this.sessions.size >= this.maxSessions) {
      const oldestKey = this.sessions.keys().next().value;
      if (oldestKey) {
        this.sessions.delete(oldestKey);
        this.inspections.delete(oldestKey);
        this.logs.delete(oldestKey);
        this.annotations.delete(oldestKey);
        this.snapshots.delete(oldestKey);
      }
    }

    this.sessions.delete(id); // delete and set to refresh insertion order (LRU)
    this.sessions.set(id, session);
    this._scheduleSave();
    return session;
  }

  getSession(id) {
    if (!id) return null;
    const session = this.sessions.get(id);
    if (!session) return null;
    if (session.filePath) {
      const resolved = this.resolveFilePath(session.filePath);
      if (resolved) {
        try {
          const live = fs.readFileSync(resolved, 'utf8');
          if (typeof live === 'string' && live !== session.content) {
            session.content = live;
            session.updatedAt = new Date().toISOString();
          }
        } catch (err) { if (err) { /* best-effort */ }
          /* ignoreOptionalFailure: fallback to memory content */
        }
      }
    }
    // Refresh LRU order on access
    this.sessions.delete(id);
    this.sessions.set(id, session);
    return session;
  }

  getLatestSession() {
    if (this.sessions.size === 0) return null;
    // Returns the most recently updated/accessed session (last in Map iteration)
    const entries = Array.from(this.sessions.values());
    return entries[entries.length - 1] || null;
  }

  listSessions() {
    return Array.from(this.sessions.values()).map(s => ({
      id: s.id,
      title: s.title,
      componentType: s.componentType,
      viewport: s.viewport,
      theme: s.theme,
      filePath: s.filePath,
      variantsCount: s.variants ? s.variants.length : 0,
      hasControls: !!s.controls,
      hasMockData: !!s.mockData,
      snapshotsCount: this.snapshots.has(s.id) ? this.snapshots.get(s.id).length : 0,
      updatedAt: s.updatedAt,
      contentLength: (s.content || '').length
    })).sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
  }

  // --- Mock Data ---
  setMockData(canvasId, mockData = null) {
    let session = this.getSession(canvasId);
    if (!session) {
      session = this.createOrUpdateSession({ id: canvasId, title: canvasId, content: '' });
    }
    session.mockData = mockData;
    return session;
  }

  getMockData(canvasId) {
    const session = this.getSession(canvasId);
    return session ? (session.mockData || {}) : null;
  }

  // --- Version Snapshots ---
  getSnapshots(canvasId = null, limit = 10) {
    if (canvasId) {
      if (this.snapshots.has(canvasId)) {
        return this.snapshots.get(canvasId).slice(0, limit);
      }
      return [];
    }
    const all = [];
    for (const list of this.snapshots.values()) {
      all.push(...list);
    }
    return all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, limit);
  }

  getSnapshot(canvasId, snapshotId) {
    const list = this.getSnapshots(canvasId, 50);
    return list.find(s => s.id === snapshotId) || null;
  }

  getLatestPreviousSnapshot(canvasId) {
    const list = this.getSnapshots(canvasId, 1);
    return list.length > 0 ? list[0] : null;
  }

  // --- Props Controls ---
  setControls(canvasId, controls = {}, values = {}) {
    const session = this.getSession(canvasId);
    if (!session) return null;
    session.controls = controls;
    session.controlValues = { ...(session.controlValues || {}), ...values };
    return session;
  }

  updateControlValues(canvasId, values = {}) {
    const session = this.getSession(canvasId);
    if (!session) return null;
    session.controlValues = { ...(session.controlValues || {}), ...values };
    return session.controlValues;
  }

  // --- Inspections ---
  recordInspection(record = {}) {
    const canvasId = record.canvasId || 'default';
    const inspection = {
      id: `insp-${crypto.randomBytes(4).toString('hex')}`,
      canvasId,
      selector: record.selector || '',
      tagName: record.tagName || '',
      idAttr: record.idAttr || '',
      className: record.className || '',
      innerText: (record.innerText || '').slice(0, 500),
      outerHtml: (record.outerHtml || '').slice(0, 1000),
      attributes: record.attributes || {},
      rect: record.rect || null,
      status: record.status || 'open',
      resolutionNote: record.resolutionNote || null,
      timestamp: new Date().toISOString()
    };

    this.lastInspection = inspection;

    if (!this.inspections.has(canvasId)) {
      this.inspections.set(canvasId, []);
    }
    const list = this.inspections.get(canvasId);
    list.unshift(inspection);
    if (list.length > 50) list.pop(); // keep last 50

    return inspection;
  }

  getLastInspection(canvasId = null) {
    if (canvasId) {
      if (this.inspections.has(canvasId)) {
        const list = this.inspections.get(canvasId);
        return list.length > 0 ? list[0] : null;
      }
      return null;
    }
    return this.lastInspection;
  }

  getInspections(canvasId = null, limit = 20) {
    return this.listInspections(canvasId, limit);
  }

  listInspections(canvasId = null, limit = 20) {
    if (canvasId) {
      if (this.inspections.has(canvasId)) {
        return this.inspections.get(canvasId).slice(0, limit);
      }
      return [];
    }
    const all = [];
    for (const list of this.inspections.values()) {
      all.push(...list);
    }
    return all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, limit);
  }

  clearInspections(canvasId = null) {
    if (canvasId) {
      this.inspections.delete(canvasId);
    } else {
      this.inspections.clear();
      this.lastInspection = null;
    }
  }

  // --- Telemetry & Error Logs ---
  recordLog(record = {}) {
    const canvasId = record.canvasId || 'default';
    const entry = {
      id: `log-${crypto.randomBytes(4).toString('hex')}`,
      canvasId,
      level: record.level || 'info', // 'error' | 'warn' | 'info'
      message: String(record.message || '').slice(0, 1000),
      stack: record.stack ? String(record.stack).slice(0, 2000) : null,
      status: record.status || 'open',
      resolutionNote: record.resolutionNote || null,
      timestamp: new Date().toISOString()
    };

    if (!this.logs.has(canvasId)) {
      this.logs.set(canvasId, []);
    }
    const list = this.logs.get(canvasId);
    list.unshift(entry);
    if (list.length > 100) list.pop();

    return entry;
  }

  getLogs(canvasId = null, level = null, limit = 50) {
    let list = [];
    if (canvasId) {
      if (this.logs.has(canvasId)) {
        list = this.logs.get(canvasId);
      } else {
        return [];
      }
    } else {
      for (const l of this.logs.values()) {
        list.push(...l);
      }
      list.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }

    if (level && level !== 'all') {
      list = list.filter(item => item.level === level);
    }
    return list.slice(0, limit);
  }

  clearLogs(canvasId = null) {
    if (canvasId) {
      this.logs.delete(canvasId);
    } else {
      this.logs.clear();
    }
  }

  // --- Visual Annotations ---
  recordAnnotation(record = {}) {
    const canvasId = record.canvasId || 'default';
    const annotation = {
      id: `ann-${crypto.randomBytes(4).toString('hex')}`,
      canvasId,
      comment: String(record.comment || '').slice(0, 500),
      selector: record.selector || '',
      tagName: record.tagName || '',
      box: {
        x: Math.round(record.box?.x ?? record.x ?? 0),
        y: Math.round(record.box?.y ?? record.y ?? 0),
        width: Math.round(record.box?.width ?? record.width ?? 0),
        height: Math.round(record.box?.height ?? record.height ?? 0)
      },
      status: record.status || 'open',
      resolutionNote: record.resolutionNote || null,
      timestamp: new Date().toISOString()
    };

    if (!this.annotations.has(canvasId)) {
      this.annotations.set(canvasId, []);
    }
    const list = this.annotations.get(canvasId);
    list.unshift(annotation);
    if (list.length > 50) list.pop(); // keep last 50

    return annotation;
  }

  getAnnotations(canvasId = null, limit = 20) {
    if (canvasId) {
      if (this.annotations.has(canvasId)) {
        return this.annotations.get(canvasId).slice(0, limit);
      }
      return [];
    }
    const all = [];
    for (const list of this.annotations.values()) {
      all.push(...list);
    }
    return all.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)).slice(0, limit);
  }

  getLastAnnotation(canvasId = null) {
    const list = this.getAnnotations(canvasId, 1);
    return list.length > 0 ? list[0] : null;
  }

  
  resolveAnnotation(canvasId, annotationId, note = '') {
    const list = this.annotations.get(canvasId) || [];
    const item = list.find(a => a.id === annotationId);
    if (item) {
      item.status = 'resolved';
      item.resolutionNote = note || 'Resolved by agent';
      item.resolvedAt = new Date().toISOString();
      return item;
    }
    return null;
  }

  clearAnnotations(canvasId = null) {
    if (canvasId) {
      this.annotations.delete(canvasId);
    } else {
      this.annotations.clear();
    }
  }


  // Compatibility aliases and accessors (#154)
  addInspection(canvasId, data = {}) {
    return this.recordInspection({ ...data, canvasId });
  }

  addLog(canvasId, levelOrData = 'info', message = '') {
    if (typeof levelOrData === 'object' && levelOrData !== null) {
      return this.recordLog({ ...levelOrData, canvasId });
    }
    return this.recordLog({ canvasId, level: levelOrData, message });
  }

  addAnnotation(canvasId, data = {}) {
    return this.recordAnnotation({ ...data, canvasId });
  }

  setControlValues(canvasId, values) {
    return this.updateControlValues(canvasId, values);
  }

  getControls(canvasId) {
    const s = this.getSession(canvasId);
    return s ? (s.controls || null) : null;
  }

  getControlValues(canvasId) {
    const s = this.getSession(canvasId);
    return s ? (s.controlValues || {}) : {};
  }

  clear(wipeDisk = false) {
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    this.sessions.clear();
    this.inspections.clear();
    this.logs.clear();
    this.annotations.clear();
    this.snapshots.clear();
    this.lastInspection = null;
    if (wipeDisk) {
      if (this.persistencePath && fs.existsSync(this.persistencePath)) {
        try {
          fs.unlinkSync(this.persistencePath);
        } catch (err) { if (err) { /* best-effort */ } /* ignoreOptionalFailure */ }
      }
    }
  }
}

