import { APPEARANCE_ROUTES, ROUTES } from './useRouter.js'

// Pages in the Panel shell that remain usable without Sunshine. The online-mode
// view is deliberately one of these: a missing/old Core reports unavailable in
// the page itself instead of replacing it with the generic host-offline screen.
export const OFFLINE_AVAILABLE_ROUTES = new Set([
  ROUTES.DOCTOR, ROUTES.RESET, ROUTES.SUNSHINE_SERVICE, ROUTES.DEVELOPER, ROUTES.PANEL_SETTINGS,
  ROUTES.ONLINE_MODE, ...APPEARANCE_ROUTES, ROUTES.AI_ASSISTANT, ROUTES.HELP, ROUTES.ABOUT,
  ROUTES.ANNOUNCEMENTS, ROUTES.SETTINGS_HUB, ROUTES.DIAGNOSTICS, ROUTES.WELCOME,
  ROUTES.DEV_ISSUES, ROUTES.DEV_LOGS, ROUTES.DEV_API, ROUTES.DEV_FLAGS, ROUTES.DEV_BUILD,
  ROUTES.DEV_TESTS, ROUTES.DEV_HUB,
])

export const offlineOverlayFor = (hostUnusable, route) => hostUnusable && !OFFLINE_AVAILABLE_ROUTES.has(route)
