import './_testing/foundationUi.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { ICONS } from 'foundation-ui/icons'

const [{ offlineOverlayFor }, { ROUTES }, { BAR_GROUP_OF, barCurrent, railItems }, { onlineModeText }, { zh }, { en }] = await Promise.all([
  import('./panelAvailability.js'), import('./useRouter.js'), import('./panelNav.js'), import('../ctxmenu/kanadeOnlineMode.js'), import('../desktop/i18n/zh.js'), import('../desktop/i18n/en.js'),
])

test('online mode is a first-level destination immediately after overview, and uses the correct selected rail', () => {
  const items = railItems(zh, {}, 'zh')
  assert.deepEqual(items.map(({ id }) => id).slice(0, 3), ['overview', 'online-mode', 'stream'])
  assert.equal(items[1].label, '在线模式')
  assert.equal(items[1].icon, 'public')
  assert.ok(ICONS[items[1].icon], 'the online-mode rail icon is bundled locally')
  assert.equal(ROUTES.ONLINE_MODE, 'online-mode')
})

test('online mode remains reachable on the narrow bar through More, which stays selected', () => {
  assert.equal(BAR_GROUP_OF['online-mode'], 'more')
  assert.equal(barCurrent('online-mode'), 'more')
  assert.equal(onlineModeText('zh', 'panel.title'), '在线模式')
  assert.equal(onlineModeText('en', 'panel.title'), 'Online mode')
  assert.equal(onlineModeText('de', 'panel.title'), 'Online mode', 'unsupported translations use the existing English fallback')
})

test('the page is kept visible when the host is offline so Core status can report unavailable/unsupported honestly', () => {
  const needsNoHost = new Set([ROUTES.ONLINE_MODE])
  assert.equal(offlineOverlayFor(true, ROUTES.ONLINE_MODE, needsNoHost), false)
  assert.equal(offlineOverlayFor(true, ROUTES.HOME, needsNoHost), true)
  assert.equal(offlineOverlayFor(false, ROUTES.HOME, needsNoHost), false)
})
