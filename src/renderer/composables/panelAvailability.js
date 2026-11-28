// The main shell owns the authoritative set of pages that work without the
// host (including the online-mode status page). Keep this helper independent of
// the route list so navigation policy is not duplicated between modules.
export const offlineOverlayFor = (hostUnusable, route, needsNoHost) => hostUnusable && !needsNoHost.has(route)
