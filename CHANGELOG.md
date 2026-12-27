## 0.2.48 (2026-12-27)

### Compatibility
- DSH `0.4.0-rc.1`: `engines.dsh` and DSH `@deepseek-ai/dsh-*` peer ranges extended with `>=0.4.0-rc.1 <0.5.0-0` while preserving 0.2/0.3 support (#260).
- Verified DSH 0.4 runtime/UI contracts and added semver regression coverage.

## 0.2.47 (2026-12-24)

### Added
- Vendored internal dsh-plugin-kit 0.2.0 into lib/kit/ (no runtime package dependency).
- Standard files and scripts/dsh-plugin-check.mjs; npm run check:self.

## 0.2.46 (2026-12-22)

### Fixed
- Updater CLI working directory fallback honors DSH_HOME instead of always using ~/.dsh.

## 0.2.45 (2026-12-22)

### Fixed
- LAN requests are rejected fail-closed when connection.requestRejection is absent (DSH 0.3) (#245).

## 0.2.44 (2026-12-19)

- DSH 0.3 Desktop (#242): one-click updater honors the admitted owner Peer from DSH 0.3 WebServer for shell-forwarded requests without Origin/Referer/Sec-Fetch-Site; legacy checks remain.
- Tests: added Desktop peer cases.

## 0.2.43 (2026-12-14)

- Chore (#240): добавлен `scripts/check-module-size.mjs` — базовый лимит 800 строк для серверных модулей, пять документированных исключений с жёсткими cap'ами; скрипт входит в `npm test`. Таблица фактических размеров и обоснований добавлена в `docs/design/DESIGN.md` §13.
- Fix: `engines.dsh` (отсутствовал) и DSH peer-диапазоны получили явный arm `>=0.3.0-alpha.1 <0.4.0-0`; новый `test/core-range.test.mjs` проверяет `0.3.0-rc.1` на default semver.
- Test: `@deepseek-ai/schemastery` добавлен в devDependencies — без него тесты шли на stub-схеме и падали (#149/#213). Обновлено устаревшее ожидание «prototype.volatile отсутствует»: schemastery 3.18 предоставляет нативный helper.
- Fix: `defineTool` снова отклоняет не-объектные аргументы (`invalid arguments`), как требует контракт DSH tools (#147).
- CI: минимальный workflow `ci.yml` (npm ci + npm test + pack:check).

## 0.2.38

## 0.2.42

- Refactor: чистые помощники Projects Hub (`escapeHtml`, `getComponentIcon`) вынесены из тела обработчика в `lib/hub-html.js`; порядок регистрации роутов не менялся (#233).

## 0.2.41

- Refactor: встроенные демо-исходники (`LEGACY_CALC_DEMO_CODE`, `CALC_DEMO_CODE`, `DASH_DEMO_CODE`) вынесены из тела `apply()` в `lib/demo-code.js`. Логика починки демо-сессий и порядок регистрации не менялись (#233).

## 0.2.40

- Refactor: статическая MIME-таблица превью вынесена из тела обработчика в `lib/mime-map.js` (`MIME_TYPES`). Порядок регистрации роутов и замыкания `apply()` не менялись (#233).

## 0.2.39

- Refactor: таблица методов API-роутов и разворачивание конфига вынесены из `lib/index.js` в `lib/api-route-methods.js` и `lib/config-helpers.js`. Порядок регистрации роутов и порядок создания замыканий не менялись — `apply()` остаётся единственной точкой сборки (#233).

### Fixed
- 19 пустых `catch` устранены в браузерных половинах: 15 в `lib/client.js` и 4 в runtime, внедряемом `lib/sandbox.js`; сбой фонового запроса или телеметрии теперь виден в debug-консоли, а не исчезает (#231).
- `lib/security.js` сведён к одному пути проверки доверия: удалены неиспользуемые `isTrustedHost`, `rejectUntrustedRequest` и `rejectUntrustedWrite`; единственный вход — `getRejectionStatus`/`getWriteRejectionStatus`, `isTrustedRequest`/`isTrustedWriteRequest` остались тонкими обёртками. Правило зафиксировано в `docs/design/DESIGN.md` («Route policy») и в тесте (#234).
- Для #232 зафиксирована классификация: `console.*` в этом плагине встречается только в браузерных половинах (`lib/client.js`, внедряемый runtime) и в fallback `lib/logger.js`; серверных вызовов нет.

### Tests
- `test/security_single_path.test.mjs`: удалённые помощники не возвращаются, канонические вердикты fail-closed без сокета, комментарий политики на месте.

## 0.2.37 (2026-11-13)

### Fixed
- **Worktree Housekeeping Cleanup (#228)**: Removed stale merged worktrees and branches for `fix/dsh-live-canvas-config-forms`, `fix/dsh-live-canvas-settings-namespace`, and `fix/dsh-live-canvas-settings-scope` after proving full ancestor ancestry against `origin/main`.
- **Release Tarball & Pack Validation (#227)**: Removed outdated tarball `goodandready-dsh-live-canvas-0.2.23.tgz` from source checkout. Integrated `scripts/pack-check.mjs` and `npm run pack:check` to enforce zero release archives in source root, verify pack size limits (<262,144 bytes per file), and ensure presence of all mandatory distribution files.
- **Client Theme Token Compliance (#229)**: Replaced hardcoded color literals (`#172433` and `#fff`) in `lib/client.js` with semantic DSH design system tokens (`var(--dsw-alias-bg-layer-3)` and `var(--dsw-alias-label-primary)`), introducing `.dlc-chat-card-status-badge` for seamless adaptability across both light and dark themes.
- **Architectural Documentation Alignment (#226)**: Synchronized module sizes and rationale in `docs/design/DESIGN.md` with actual code metrics (`lib/index.js`, `lib/transpiler.js`, `lib/sandbox.js`, `lib/store.js`), documenting the architectural necessity of centralized Cordis route dispatch and Babel standalone in-memory compilation. Added automated tests preventing documentation drift.

## 0.2.36 (2026-11-09)

### Fixed
- **Snapshot HTML Output Schema Validation (#224, GitHub #7)**: Declared missing `sourceType` and `html` fields in `output.schema.properties` of tool `live_canvas_capture_snapshot` (`additionalProperties: false`), resolving output rejection errors in DSH tool runner when `format: 'html'` is requested.
- **Complete Standalone HTML Snapshot Return (#224, GitHub #7)**: Provided complete standalone HTML document in the `html` field upon capturing HTML snapshots instead of only exposing a truncated 1200-character snippet in `snapshotSnippet`.
- **Tool Output Schema Integrity Audit (#224)**: Verified all 31 agent tool definitions to ensure 100% compliance between execution return payloads and their declared output schemas.

## 0.2.35 (2026-10-28)

### Fixed
- **Better Sidebar Duplicate Tab Kind Elimination (#222)**: Suppressed legacy fallback `betterSidebar.registerTab` when native `sidebarRightTabs` is present, preventing duplicate `tab kind "live-canvas" is already registered (extension)` runtime collision thrown by Better Sidebar's native surface bridge.
- **Better Sidebar File Viewer Retention (#222)**: Preserved unconditional registration of `betterSidebar.registerFileViewer` across all host environments so file tree context previews remain fully functional.
- **Cordis Context Root Service Resolution (#222)**: Enhanced `getService(c, name)` helper to inspect `c.root[name]` when property access on child contexts triggers Cordis uninjected proxy exceptions, ensuring reliable detection of host services regardless of fiber injection state.
- **Startup Order & Dynamic Handshake Safety (#222)**: Ensured seamless coordination regardless of plugin activation order. If Better Sidebar activates first, its fallback tab is automatically revoked when `registerNativeSidebar` mounts; if native sidebar disposes, the fallback tab gracefully reactivates.

## 0.2.34 (2026-10-26)

### Fixed
- **Markdown Routing to Host Editor (#220, GitHub PR #6)**: Leave ordinary Markdown files to the host file editor instead of opening Live Canvas, preventing ENOENT errors when clicking canvas links in chat. Explicit Canvas URLs, including IDs ending in `.md`, remain supported.
- **Viewport Lifecycle & Hidden Panel Cleanup (#220, GitHub PR #6)**: Mount only the active standard or Matrix viewport (1 iframe standard, 3 Matrix, 0 hidden). Hidden sidebar panels release their preview documents and update connection while retaining the selected Canvas and panel controls (`tabInfo.tab.visible`).
- **Shared SSE Update Stream (#220, GitHub PR #6)**: Share one update stream per visible workspace across embedded previews (`Projects Hub` and sandbox frames via `?parentManaged=1`), avoiding 4–5 duplicate EventSource connections. Standalone tabs and inline chat previews retain independent hot reload.
- **Race Condition & Connection Cleanup (#220, GitHub PR #6)**: Abort background discovery and guard late responses so cleanup cannot be followed by an orphaned EventSource. Refresh every active Matrix frame without switching to an unrelated Canvas.
- **Strict Address & Demo Validation (#220, GitHub PR #6)**: Return HTTP 404 for unknown Canvas IDs, HTTP 400 for malformed URI encoding, and validate server-owned demo templates (`calc`, `dash`).
- **Headless & Test Environment Safety (#220)**: Guarded `window.location.origin` lookups with safe fallbacks, ensuring robust execution in Node.js, test runners, and environments without DOM `location`.

### Fixed
- Leave ordinary Markdown files to the host file editor instead of opening Live Canvas. Explicit Canvas URLs, including IDs ending in `.md`, remain supported.
- Mount only the active standard or Matrix viewport. Hidden sidebar panels release their preview documents and update connection while retaining the selected Canvas and panel controls.
- Share one update stream per visible workspace across its embedded previews, including Projects Hub. Standalone tabs and inline chat previews retain independent hot reload.
- Abort background discovery and guard late responses so cleanup cannot be followed by a new EventSource. Refresh every active Matrix frame without switching to an unrelated Canvas.
- Detect native sidebar providers during startup before registering the legacy fallback, avoiding duplicate tab kinds on Cordis hosts.

Preview documents are recreated when a hidden panel is shown again or its viewport mode changes. Transient state inside a preview, such as an unsaved React counter, may reset; the selected Canvas remains unchanged.

## 0.2.33 (2026-10-22)

### Fixed
- **Cordis Proxy Safe Resolution (#218, GitHub #5)**: Introduced `getService(c, name)` helper using `c.get(name)` and defensive property reading across client side, preventing `Error: cannot get property ... without inject` crashes in `openLiveCanvasInSidebar` and `registerNativeSidebar` when optional services (`sidebarRight`, `betterSidebar`, `slots`, `locale`) are not in `inject`.
- **DSH 0.2.x Sidebar Tab Hook (#218, GitHub #5)**: Supported DSH 0.2.x standard hook prop `props.useTabInfo` in `NativeLiveCanvasTab` with backwards-compatible fallback to `props.hooks.tabInfo`, ensuring the tab resolves resource address correctly and attaches to the target canvas instead of mounting an unlinked `'default'` canvas.
- **Guide Entry Schema Compliance (#218, GitHub #5)**: Added explicit `id: 'live-canvas'` to the sidebar guide entry declaration, preventing duplicate-id collisions and schema validation errors in `dsh-client-ui-sidebar-right`.
- **Toast Notification Engine (#218, GitHub #5)**: Implemented `showToast(msg)` with state management and auto-dismiss timer in `LiveCanvasWorkspace`, eliminating 28+ `ReferenceError: showToast is not defined` crashes.
- **File Open Error Handling (#218, GitHub #5)**: Narrowed `openFile` error catching so general runtime exceptions or network hiccups no longer trigger false "File Access Restricted" modals; only genuine sandbox/root violation codes (`ERR_PATH_OUTSIDE_ROOTS`, `ERR_ACCESS_DENIED`) activate restricted access reporting.
- **Storybook Sessions Refresh (#218, GitHub #5)**: Fixed Storybook matrix generation handler to call existing `loadSessionsAndFiles()` instead of non-existent `fetchSessions()`.
- **Visual Annotations Sandbox Scope (#218, GitHub #5)**: Declared `let annotationCanvas = null;` in `lib/sandbox.js` injected runtime, preventing `Uncaught ReferenceError: annotationCanvas is not defined` when enabling visual annotation mode.

## 0.2.32 (2026-10-21)

### Fixed
- **Cordis Context Proxy Guard**: Handled strict Cordis Context Proxy exceptions when reading `connection` service on contexts without injection, safely subscribing via `ctx.inject(['connection'])` while preserving loopback admission (#215).

# Changelog

Notable changes to `@goodandready/dsh-live-canvas`.

## 0.2.31 (2026-10-21)

### Security
- **LAN Client Authentication & Write Route Protection (#215)**: Integrated DSH connection service authentication (`ctx.connection.requestRejection(req)`) across all HTTP route families. Prevented unauthenticated LAN callers without `Origin` header from accessing `/dsh-live-canvas/events`, `/api/logs`, `/api/annotate`, and mutating endpoints (`save-content`, `save-classes`, `save-reorder`). Mutating endpoints now strictly enforce peer session admission via `getWriteRejectionStatus`.

## 0.2.30 (2026-10-14)

### Fixed
- **Route Family Origin & Authentication Gating**: Protected all registered route families (`/events`, `/sandbox`, `/diff`, `/matrix`, `/timetravel`, `/assets`, and `/api`) with strict `isTrustedRequest` origin/loopback verification, blocking unauthenticated LAN or cross-site exploration of session code, history, and workspace files (#213).
- **Dynamic Volatile Configuration Reactivity**: Added reactive observation of `loader/volatile-update`, `config`, and `settings/document-updated` Cordis lifecycle events, dynamically updating active settings across `PreviewStore`, `WorkspaceWatcher`, and agent tools without harness restart (#213).
- **Host-Wide Prototype Mutation Elimination**: Removed monkey-patching of `Schema.prototype.volatile` on the shared Schemastery host class, introducing safe local `markVolatile(schema)` wrapping with `.extra("volatile", true)` to preserve isolation for neighboring Cordis plugins (#213).
- **Updater Status Endpoint Authorization**: Gated updater GET/HEAD status endpoint (`/api/dsh-live-canvas/update`) with `isTrustedStatusRequest`, preventing unauthenticated LAN disclosure of installed and available plugin versions (#213).

## 0.2.29

### Fixed
- **Projects Hub Attribute Sanitization**: Enforced full HTML escaping (`escapeHtml`) on `data-file-path`, `data-title`, and `data-path` attributes in Projects Hub so filenames with single/double quotes (`"`, `'`) or HTML tags never break DOM attributes (#211).
- **Projects Hub postMessage Origin Restriction**: Scoped `window.parent.postMessage` events (`dlc_open_session`, `dlc_open_file`, `dlc_session_created`) in Projects Hub to explicit `targetOrigin` (`window.location.origin`) instead of wildcard `'*'` (#211).
- **Logger Console Fallback Contract**: Documented the architectural fallback of `lib/logger.js` to standard `console.*` methods in `docs/design/DESIGN.md` when Cordis logger context is absent (#211).

## 0.2.28

### Fixed
- **Mobile QR Code ISO/IEC 18004 Compliance**: Replaced custom hand-rolled QR generator with standard `qrcode` dependency, guaranteeing 100% ZXing decoding accuracy for arbitrary URL lengths and payloads (#181).
- **Multi-File ESM Bundler Scoping & Repeated Imports**: Wrapped inlined modules in IIFE closures with exported scope objects to eliminate top-level identifier collisions across modules; resolved repeated imports from the same file and JSON named import aliases (#194).
- **Session Dependency Cache Invalidation**: Extended cache key fingerprinting to hash imported local child files, automatically invalidating transpile cache upon dependency file modifications (#174).
- **Vue 3 SFC Preview Engine**: Added support for `<script setup>` top-level variable extraction and automatic exposure to `<template>`; corrected Options API server-side `export default` transformation; guarded Tailwind initialization for offline environments (#178).
- **DOM Class Persistence & Precise Targeting**: Updated `save-classes` handler to target elements by exact selector ID/class and preserved pristine class names before DOM mutation (#168).
- **Standalone HTML Export Offline Self-Containment**: Pre-rendered static component markup directly into `<div id="root">` / `<div id="app">` for immediate offline preview fallback without network access (#179).
- **Visual Audit Viewport & CSS Inspection**: Added support for specific viewports (`mobile`, `tablet`, `desktop`); added inspection of CSS `inline-size`, `min-inline-size`, `width`, and `min-width` in `<style>` blocks and inline styles, failing audit on viewport overflow (#183).
- **Vision Import Contract Alignment**: Reconciled documentation and tool schemas across READMEs, DESIGN.md, and tool definitions to clarify reference import scaffolding (#182).
- **Projects Hub Demo Serialization**: Serialized demo source templates (`CALC_DEMO_CODE`, `DASH_DEMO_CODE`) into Projects Hub client script (#208).
- **Console Telemetry Bridge**: Routed validated sandbox log events from trusted parent client to `/dsh-live-canvas/api/logs` via same-origin POST (#209).
- **Test Environment & Options Contract**: Created `test/_setup.mjs` ensuring complete isolation of test runs from caller's `~/.dsh` environment; updated workspace roots option contract (#177, #207).

## 0.2.27

### Added
- **Design System Themes Selector & Dynamic CSS Variables**: Added interactive theme dropdown selector in Studio toolbar populated from `THEME_PRESETS`; updated `GET /dsh-live-canvas/api/themes` with ready-to-use `cssVariables`, and added `dlc_set_theme_preset` message handling in sandbox iframe to dynamically apply theme CSS variables (#193).
- **Interactive Artifact Templates API**: Added `GET /dsh-live-canvas/api/artifact-template?type=(wireframe|plan|diagram|prototype)` endpoint generating live, interactive HTML artifacts using domain model engines (`wireframe.js`, `plan.js`, `diagram.js`, `prototype.js`) instead of static stubs (#192).
- **Full Studio Feedback i18n Localization**: Localized all toast feedback notifications in `lib/client.js` with 100% key parity across `en` (161 keys) and `zh` (161 keys) dictionaries, maintaining strictly zero Cyrillic characters in `lib/*.js` (#196).

### Fixed
- **Vision Import Path Validation & Genuine Visual Reference Layout**: Updated `live_canvas_vision_import` to validate `imagePath` and `imageUrl` fail-closed; if no pre-generated code is supplied, imports a genuine visual reference layout embedding the verified image (`reference_import` mode) rather than fabricating dummy UI layouts (#182).
- **Visual Audit DOM & Structural Verification**: Refactored `live_canvas_visual_audit` to reject non-existent or empty canvas sessions (fail-closed); performs comprehensive inspections for missing image `alt` tags, empty buttons, unlabelled inputs, and fixed mobile viewport width overflows (`w-[...px]` > 360px), calculating real scores and reporting unverified dynamic runtime criteria (#183).
- **Studio Populate Mock Integration & Sandbox Interceptor**: Connected the «⚡ Mocks» toolbar button to `POST /dsh-live-canvas/api/mock` to persist datasets to session state, postMessage `dlc_set_mock_data` to sandbox iframe, and dynamically intercept matching fetch requests (#189).

## 0.2.26

### Added
- **Vue 3 SFC Preview Support**: Added full support for Vue 3 Single File Components with `<template>` and `<script setup>` syntax, automatic component detection in `autoDetectType`, live runtime compilation via Vue 3 global CDN in `buildVueWrapper`, and officially added `'vue'` to the `componentType` schema enum (#178).
- **Scannable ISO/IEC 18004 Mobile QR Code**: Replaced placeholder box styling with a pure-JS QR code matrix generator (`createQrMatrix` & `generateSimpleQrSvg`) in `lib/share.js`, encoding the actual canvas URL into a scannable SVG (#181).
- **W3C Design Tokens DTCG Integration**: Extended `parseDesignTokens` to support W3C DTCG `$value`/`$type` syntax without emitting metadata CSS variables; added `apply_tokens` action in `live_canvas_figma_bridge` and `POST /dsh-live-canvas/api/tokens` HTTP endpoint (#191).
- **Host Web Audio FX & SSE Sound Playback**: Integrated Web Audio synthesizer into host client (`lib/client.js`), added SSE `sound` event broadcasting to `eventHub` and `live_canvas_sound_fx`, and enabled tactical audio feedback (#185).

### Fixed
- **Multi-File Bundler Default Import Alias Bug**: Fixed unexpanded literal `$1` emission in `bundleMultiFileReact`; properly aliases default exported functions and classes to imported identifiers (`const Alias = OrigName`), and added local `.json` file inlining and named aliases (`import { orig as alias }`) (#194).
- **Standalone HTML Bundle React/JSX Execution**: Updated `buildStandaloneHtmlBundle` to compile React components using React 18, Babel runtime, and root mount point instead of dumping uncompiled JSX inside a static div (#179).
- **Figma Export Artifact Delivery**: Updated `live_canvas_figma_bridge` to return `figmaSvg`, `title`, and `instructions` in the tool output schema and execution response instead of discarding the artifact (#184).

## 0.2.25

### Added
- **Split-View Code Editor Drawer**: Implemented collapsible `dlc-code-drawer` panel in client UI with keyboard shortcut <kbd>Ctrl+S</kbd> / <kbd>Cmd+S</kbd>, live code loading from `GET /api/sessions?canvasId=...`, and disk-backed persistence (#186).
- **Two-Way Tailwind Class Persistence**: Implemented disk-backed element class persistence in `POST /api/save-classes` for both HTML (`class="..."`) and JSX/TSX (`className="..."`), broadcasting both `classes_updated` and `update` SSE events (#168).

### Fixed
- **Content Saving and Text Insertion API**: Supported `fullContent`, `content`, `appendContent`, and `mode` (`replace`, `insert`, `append`), with strict payload validation (400 on empty, 422 with `{ replaced: false }` if text to replace is not found) and disk synchronization (#167).
- **Relative Path Session Persistence & Empty File Cache Invalidation**: Allowed relative paths within `workspaceRoots` to survive harness restart in `PreviewStore._loadFromDisk()`. Ensured empty files (`""`) update session state cleanly without leaving stale cached previews (#175).
- **Canary Content in HTML Snapshots**: Overloaded `buildStandaloneHtml` to accept session objects or strings; ensured `live_canvas_capture_snapshot` passes session metadata and returns full rendered HTML (#180).
- **Settings Enforcement**: Wired `defaultViewport`, `enableHotReload`, `enableFileWatcher`, and `autoOpenOnHtmlGen` settings into `PreviewStore`, `WorkspaceWatcher`, and client UI (#190).

## 0.2.24

### Security & Isolation
- **Eliminated `allow-same-origin` from All Sandboxed Iframes**: Removed the final remaining `allow-same-origin` sandbox directive from `lib/timetravel.js`, achieving zero occurrences across the entire package. All frame interactions (`save_text_edit`, `save_classes`, `save_reorder`, `annotate`, `inspect`) now communicate via a secure `postMessage` bridge with the parent host frame (#198).
- **Private LAN Mode Support (`dsh-lanmode`) & Fail-Closed Guard**: Added `isPrivateLanAddress` recognizing RFC 1918 private subnets in `isTrustedRequest`, eliminating HTTP 403 Forbidden errors when accessing canvas previews across the local network. Fixed fail-open socket bug when remoteAddress cannot be resolved (#199, #156).
- **Restricted Internal API Read Routes**: Enforced `isTrustedRequest` on all internal `/dsh-live-canvas/api/*` endpoints (including `GET /api/sessions`, `/api/workspace-files`, `/api/logs`), protecting workspace structure and active sessions from cross-site discovery (#157).
- **Strict Sandbox CSP & Framing Policy**: Enforced `X-Frame-Options: SAMEORIGIN` and strict CSP headers on preview endpoints (#161).

### Fixed
- **Safe Substring Replacement for WYSIWYG Saves**: Implemented `safeReplaceSubstring` to prevent regex replacement pattern expansion (`$1`, `$&`, `$'`) from user text, and added `occurrenceIndex` targeting matching DOM elements to avoid corrupting duplicate text (#159, #200).
- **Accurate Buffer Byte Accounting & Persistence Limits**: Rewrote `parseBody` to check `Content-Length` headers before streaming and measure bytes by `Buffer.byteLength` rather than UTF-16 code units. Enforced a 5 MB per session content limit and 10 MB maximum file size on `sessions.json` (#158, #201).
- **Unlink on Disk Wipe in PreviewStore**: Fixed `store.clear(wipeDisk = true)` to remove the persistence file using `fs.unlinkSync` instead of saving cleared maps (#160).
- **Valid npm Package Name Sanitization**: Added `sanitizeNpmPackageName` in `packager.js` prefixing purely numeric names and Node core builtins with `pkg-`, and filtering invalid characters (#162).
- **Cordis Logger Integration**: Created `lib/logger.js` bound to `ctx.logger('dsh-live-canvas')` and cleaned up direct `console.*` calls across host modules (#150).

## 0.2.23

### Added
- **Dedicated Time-Travel Route**: Registered standalone timeline viewer endpoint `/dsh-live-canvas/timetravel/:id` on webServer and API router with automatic unregister disposer (#153).
- **WorkspaceWatcher Agent Tool Injection**: Forwarded live watcher instance into `registerLiveCanvasTools` for direct operational control via `live_canvas_watch` (#172).
- **Flexible PreviewStore Compatibility Layer**: Added `addInspection`, `addLog`, `addAnnotation`, `setControlValues`, `getControls`, `getControlValues`, `createSession`, `getInspections` aliases supporting both multi-argument and unified record formats (#154).
- **Universal Export Endpoint**: Supported `GET /dsh-live-canvas/api/export?canvasId=...` alongside path-based `/api/export/:id`, and updated chat cards to link directly to export (#188).

### Fixed
- **Sandbox Browser Runtime Syntax & Reorder**: Removed duplicate `origLog` declaration and duplicate telemetry block; bound reorder POST handler to declared `SAVE_REORDER_API` constant (#163, #170).
- **Cordis Configuration Volatile Wrapping**: Implemented `.volatile()` polyfill on `Schema.prototype` and marked all plugin settings as volatile to avoid unwanted persistence of dynamic config (#149).
- **REST API Route URL Parsing**: Declared `urlObj`, `url`, and `urlPath` in API handler, resolving `ReferenceError: url is not defined` on standalone export route (#152).
- **Design Tools Safety**: Imported `fs` and `resolveSafePath` into design tools, fixing unhandled reference errors in `live_canvas_refine_element` and `live_canvas_insert_block` (#155).
- **Agent Tool Standalone HTML Export**: Imported `buildStandaloneHtml` into `preview_tools.js` for `live_canvas_export` (#171).
- **Nullable Schemas for DSH Agent Tools**: Converted `inspected`, `lastAnnotation`, and `writtenDir` output schemas to `oneOf: [{ type: '...' }, { type: 'null' }]` for strict validator compliance (#173).
- **Transpiler Cache Key & Timestamp Invalidation**: Switched cache key generation to SHA-256 digest covering full source code, custom CSS, custom JS, variants, and workspace dir, and refreshed session timestamp when disk files change (#174).
- **Client Active Session Resolution**: Removed synthetic `file_*` identifier creation, falling back cleanly to real session IDs or the hub (#187).
- **Security, Frame Isolation & Workspace Roots (Block 1)**: Enforced strict root boundaries (#164), removed `allow-same-origin` from sandboxed iframes (#165), protected non-HTML files from visual reorder overwrite (#166), canonicalized `DSH_HOME` data persistence (#176, #177), and secured Projects Hub click handlers (#195).

## 0.2.22

### Added
- **DSH 0.1.7 Settings Policy Configuration**: Host half now uses `settings.configure({ auto: false }, ctx.fiber)` managed under `ctx.effect` with cleanup disposer, eliminating calls to removed `settings.register` (#142).
- **Canonical Updater Routes and Aliases**: Client card now targets canonical `/api/dsh-live-canvas/update`, while the host registers both `/api/dsh-live-canvas/update` and `/dsh-live-canvas/api/update` alias in router and `API_ROUTE_METHODS` for seamless compatibility (#144).
- **Reactive Settings Snapshot Subscription**: Client settings card subscribes to `configForms` scope invalidations via `scope.subscribe` and `React.useSyncExternalStore` (#146).

### Fixed
- **POST Route Body Parsers & JSON Error Handling**: Unified `parseBody` with full `new Promise((resolve, reject))` error rejection, defined `readJsonBody` alias, and eliminated `ReferenceError` on `save-reorder` and `annotations/resolve` routes (#143).
- **Locale Registration Effect Ownership**: Client i18n dictionaries are registered under `ctx.effect('dsh-live-canvas: locale')` with cleanup disposer, preventing duplicate collisions during HMR and repeat apply (#145).
- **Tool Stability Test Contract Alignment**: Adjusted `stability_audit_dsh_clinebot.test.mjs` to test invalid model arguments against `@deepseek-ai/dsh-tools` validation contracts without bypassing runtime schemas (#147).

## 0.2.21

### Added
- **LRU In-Memory Compilation Caching in `transpiler.js`**: `transpileAndWrap` caches up to 50 compiled documents using a composite key (`id`, `updatedAt`, `theme`, `componentType`, content signature), delivering O(1) instantaneous responses during multi-device matrix rendering (`/matrix`), tab switching, and SSE reloads (#131).
- **HTTP 405 Method Not Allowed Handling**: Declarative `API_ROUTE_METHODS` map for all 25 canvas API endpoints returning canonical HTTP 405 with `Allow` headers when routes are requested with unsupported HTTP verbs (#132).
- **Workspace File Listing Cache in `watcher.js`**: Short-lived 3000ms TTL cache for `listWorkspaceFiles` with automated invalidation on `fs.watch` events, eliminating synchronous directory scan spikes during file picker drawer toggling (#134).
- **Internal DEV Contract Documentation**: Added `AGENTS.md`, `index.md`, and executable `deploy.sh` verification and deployment script; strictly excluded from npm and mirror distributions (#137).

### Fixed
- **UI Design System Color Conformance**: Replaced 4 hardcoded hex colors (`#ffffff` and `#fff`) in `client.js` with semantic DSH design token `var(--dsw-alias-text-contrast)` (#133).

## 0.2.20

### Fixed
- Settings no longer wait on the removed settingsScope service. The client uses configForms (#135).

## 0.2.19

### Fixed
- **Settings form can open.** The host registered the package name as the
  settings namespace. That name contains `@` and `/`, and the settings service
  only accepts a lowercase hyphenated identifier, so the form stayed on
  "unavailable". The namespace is now `dsh-live-canvas` on both sides.

## 0.2.18

### Fixed
- **Plugin page opens instead of showing a component error.** The settings card
  read the settings service before the client declared it, and the Plugins page
  mounts that card twice: once as the one-line description and once as the form.
  Both copies crashed. The client now declares the settings service. The
  description stays a single line under the title, and the form shows a loading
  or unavailable state when the service is not ready.

## 0.2.17

### Fixed
- **Settings reachable again on the plugin's own page**: the current DSH core
  (0.1.6-alpha.2) renders a plugin's configuration page only for entries registered
  in the plugin-list seat `plugins.item`. The view-aware card is now registered there
  (`id: 'dsh-live-canvas'`, order 60, static label); the row seat and the legacy
  `settings.plugin.item` card stay as fallbacks.

## 0.2.16

### Fixed
- **Settings reachable again**: the card registered into `settings.plugin.item`, a
  slot the current DSH core (0.1.6-alpha.2) no longer renders, so the plugin's
  settings were unreachable. The surface now registers into the Plugins page row
  seat `plugins.row.config` first, keyed
  `@goodandready/dsh-live-canvas#dsh-live-canvas` (`rowConfigKey(package, rowId)`):
  the plugin's row gains a configure control whose page is the settings form
  (`view: 'page'`, open and without our card chrome — the host page draws the title,
  icon, crumb and padding) plus a one-line state for `view: 'summary'`. The legacy
  seat stays registered as a fallback for older cores.

### Added
- This changelog.