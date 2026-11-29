import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { ICONS } from 'foundation-ui/icons'
import { KANADE_ONLINE_MAX_AGE_MS } from '../ctxmenu/kanadeOnlineMode.js'
import { createPanelOnlineMode } from './panelOnlineMode.js'

const at = 1_764_153_600_123
const supported = { capabilities: ['kanade-v1'], kanade: { version: 1, updated_at_ms: at, component: 'available', registration: 'registered', control: 'online' } }
function harness(read) {
  let time = at
  let tick
  const updates = []
  const mode = createPanelOnlineMode({ read, now: () => time, repeat: (fn) => { tick = fn; return 1 }, stop: (id) => assert.equal(id, 1), publish: (state, busy) => updates.push({ state, busy }) })
  return { ...mode, updates, advance(ms) { time += ms; tick() } }
}

test('failed, missing and legacy Core reads render honestly as unavailable or unsupported', async () => {
  const unavailable = harness(async () => { throw new Error('Core is disconnected') })
  await unavailable.refresh()
  assert.equal(unavailable.updates.at(-1).state.presence, 'unavailable')
  const oldCore = harness(async () => ({ capabilities: [] }))
  await oldCore.refresh()
  assert.equal(oldCore.updates.at(-1).state.presence, 'unsupported')
  assert.equal(oldCore.updates.at(-1).state.data, null)
})

test('a supported projection expires instead of keeping old online status visible', async () => {
  const mode = harness(async () => supported)
  await mode.refresh()
  assert.equal(mode.updates.at(-1).state.data.control, 'online')
  mode.advance(KANADE_ONLINE_MAX_AGE_MS + 1)
  assert.equal(mode.updates.at(-1).state.presence, 'stale')
  assert.equal(mode.updates.at(-1).state.data, null)
})

test('reader teardown discards a late Core response and releases the age timer', async () => {
  let resolve
  const mode = harness(() => new Promise((done) => { resolve = done }))
  const read = mode.refresh()
  mode.dispose()
  resolve(supported)
  await read
  assert.equal(mode.updates.at(-1).state, null)
})

test('the panel reader uses the main-window native projection, not a fetch or an auth token', () => {
  const ui = readFileSync(new URL('../components/m3e/OnlineModePage.vue', import.meta.url), 'utf8')
  const rust = readFileSync(new URL('../../../src-tauri/src/tray.rs', import.meta.url), 'utf8')
  const sidebar = readFileSync(new URL('../components/SidebarMenu.vue', import.meta.url), 'utf8')
  const home = readFileSync(new URL('../components/PanelHome.vue', import.meta.url), 'utf8')
  const availability = readFileSync(new URL('./panelAvailability.js', import.meta.url), 'utf8')
  assert.match(ui, /invoke\('panel_online_mode_state'\)/)
  assert.match(ui, /invoke\('open_panel_page', \{ page: 'pairing' \}\)/, 'reuse the registered, validated main-window PIN navigation')
  assert.doesNotMatch(ui, /\bfetch\b|local-auth\.token|tray_popup_refresh_online_mode|https?:\/\/|panel_open_native_pin/)
  assert.match(rust, /pub async fn panel_online_mode_state[\s\S]*?window\.label\(\) != "main"[\s\S]*?sunshine::get_tray_state\(\)\.await[\s\S]*?state\.online_mode\(\)/)
  const main = readFileSync(new URL('../../../src-tauri/src/main.rs', import.meta.url), 'utf8')
  const commands = readFileSync(new URL('../../../src-tauri/src/commands.rs', import.meta.url), 'utf8')
  assert.match(main, /tray::panel_online_mode_state/)
  assert.match(main, /commands::open_panel_page/)
  assert.match(commands, /"pairing"/)
  assert.doesNotMatch(main, /panel_open_native_pin/, 'do not add a redundant native command for the existing PIN route')
  assert.match(sidebar, /NEEDS_NO_HOST = new Set\(\[[^\]]*ROUTES\.ONLINE_MODE, \.\.\.APPEARANCE_ROUTES/)
  assert.match(availability, /offlineOverlayFor = \(hostUnusable, route, needsNoHost\)/)
  assert.match(sidebar, /<OnlineModePage v-else-if="entry\.id === ROUTES\.ONLINE_MODE" \/>/)
  assert.match(sidebar, /offlineOverlayFor\(hostUnusable\.value, router\.currentRoute\.value, NEEDS_NO_HOST\)/)
  assert.match(home, /<MButton variant="tonal" icon="public" @click="emit\('open', 'online-mode'\)">/)
  assert.match(sidebar, /MItem action icon="public" :title="onlineModeText\(locale, 'panel\.title'\)"/)
  assert.ok(ICONS.public, 'the home and navigation icon is in the packaged SVG icon set')
  const iconMap = ui.match(/const icons = (\{[^}]+\})/)?.[1]
  assert.ok(iconMap, 'the online-mode fields use the shared local icon set')
  const fieldIcons = [...iconMap.matchAll(/:\s*'([a-z0-9_]+)'/g)].map((match) => match[1])
  for (const name of fieldIcons) assert.ok(ICONS[name], `${name} is included in the packaged SVG icon set`)
  assert.match(ui, /MItem icon="cloud_off"/)
  assert.ok(ICONS.cloud_off, 'the unavailable state uses a bundled SVG icon')
})
