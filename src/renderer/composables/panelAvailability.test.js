import './_testing/foundationUi.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'

const [{ OFFLINE_AVAILABLE_ROUTES, offlineOverlayFor }, { ROUTES }, { BAR_GROUP_OF, barCurrent, railItems }, { zh }, { en }] = await Promise.all([
  import('./panelAvailability.js'), import('./useRouter.js'), import('./panelNav.js'), import('../desktop/i18n/zh.js'), import('../desktop/i18n/en.js'),
])

test('online mode is a first-level destination immediately after overview, and uses the correct selected rail', () => {
  const items = railItems(zh)
  assert.deepEqual(items.map(({ id }) => id).slice(0, 3), ['overview', 'online-mode', 'stream'])
  assert.equal(items[1].label, '在线模式')
  assert.equal(items[1].icon, 'cloud_circle')
  assert.equal(ROUTES.ONLINE_MODE, 'online-mode')
})

test('online mode remains reachable on the narrow bar through More, which stays selected', () => {
  assert.equal(BAR_GROUP_OF['online-mode'], 'more')
  assert.equal(barCurrent('online-mode'), 'more')
  for (const locale of [zh, en]) assert.ok(locale.m3e.nav.onlineMode)
})

test('the page is kept visible when the host is offline so Core status can report unavailable/unsupported honestly', () => {
  assert.ok(OFFLINE_AVAILABLE_ROUTES.has(ROUTES.ONLINE_MODE))
  assert.equal(offlineOverlayFor(true, ROUTES.ONLINE_MODE), false)
  assert.equal(offlineOverlayFor(true, ROUTES.HOME), true)
  assert.equal(offlineOverlayFor(false, ROUTES.HOME), false)
})
