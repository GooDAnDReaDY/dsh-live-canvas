/** Route method table consumed by the 405/Allow guard and the client. */
const API_ROUTE_METHODS = {
  '/dsh-live-canvas/api/preview': ['POST'],
  '/dsh-live-canvas/api/inspect': ['POST'],
  '/dsh-live-canvas/api/inspections': ['GET'],
  '/dsh-live-canvas/api/sessions': ['GET'],
  '/dsh-live-canvas/api/snapshots': ['GET'],
  '/dsh-live-canvas/api/mock': ['GET', 'POST'],
  '/dsh-live-canvas/api/workspace-files': ['GET'],
  '/dsh-live-canvas/api/open-file': ['POST'],
  '/dsh-live-canvas/api/save-content': ['POST'],
  '/dsh-live-canvas/api/save-classes': ['POST'],
  '/dsh-live-canvas/api/tokens': ['POST'],
  '/dsh-live-canvas/api/ai-prompt': ['POST'],
  '/dsh-live-canvas/api/standalone': ['GET'],
  '/dsh-live-canvas/api/logs': ['GET', 'POST'],
  '/dsh-live-canvas/api/annotate': ['POST'],
  '/dsh-live-canvas/api/annotations': ['GET', 'POST'],
  '/dsh-live-canvas/api/export': ['GET'],
  '/dsh-live-canvas/api/controls': ['GET', 'POST'],
  '/dsh-live-canvas/api/templates': ['GET'],
  '/dsh-live-canvas/api/save-reorder': ['POST'],
  '/dsh-live-canvas/api/artifact-template': ['GET'],
  '/dsh-live-canvas/api/themes': ['GET'],
  '/dsh-live-canvas/api/motion': ['GET'],
  '/dsh-live-canvas/api/mocks': ['GET'],
  '/dsh-live-canvas/api/share-info': ['GET'],
  '/dsh-live-canvas/api/deploy': ['GET'],
  '/dsh-live-canvas/api/sound-presets': ['GET'],
  '/dsh-live-canvas/api/annotations/resolve': ['POST'],
  '/dsh-live-canvas/api/update': ['GET', 'POST']
};

export function getAllowedMethodsForApiPath(pathname) {
  if (API_ROUTE_METHODS[pathname]) return API_ROUTE_METHODS[pathname];
  if (pathname.startsWith('/dsh-live-canvas/api/export/')) return ['GET'];
  if (pathname.startsWith('/dsh-live-canvas/api/pack/')) return ['GET'];
  if (pathname.startsWith('/dsh-live-canvas/api/timetravel/')) return ['GET'];
  return null;
}
