import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const page = readFileSync(new URL('./ControlPanelPage.vue', import.meta.url), 'utf8')
const m3e = (f) => readFileSync(new URL(`../../../node_modules/foundation-ui/src/${f}`, import.meta.url), 'utf8')

// 软件更新: choosing Mirror酱 opens the CDK field inside the same MGroup as the other rows. The field must be a row of the group (key icon inside, no loose outlined box)
const updateGroup = page.slice(page.indexOf(":title=\"t.sidebar.softwareUpdate\""), page.indexOf('<PanelOptions'))
const mirrorBlock = updateGroup.slice(updateGroup.indexOf("updateSource.source.value === 'mirror'"))

test('the Mirror酱 CDK field sits in the one group of 软件更新 and carries its key icon', () => {
  assert.equal((updateGroup.match(/<MGroup>/g) || []).length, 1, 'one group, not pieces')
  assert.match(mirrorBlock, /<MFieldItem v-model="cdkDraft" icon="key" type="password"/)
})

test('the group package makes a field among rows a row of the group (card, corners, 2 px seam)', () => {
  const css = m3e('css/notify.css')
  assert.match(css, /\.m-group:has\(> \.m-item\):has\(> \.m-fieldrow\) \{ gap: 2px; \}/)
  assert.match(css, /\.m-group:has\(> \.m-item\) > \.m-fieldrow \{ background: var\(--m-card\)/)
  assert.match(m3e('vue/MFieldItem.vue'), /slot="leading-icon"/)
})

test('the CDK status row lets its three buttons drop below the text on a narrow panel', () => {
  assert.match(mirrorBlock, /<MItem icon="verified_user" wrap /)
  assert.match(m3e('vue/MItem.vue'), /wrap: \{ type: Boolean/)
})

test('the Panel has no 退出登录 row: the WebUI keeps its own log out in a browser', () => {
  assert.doesNotMatch(page, /logout/i)
  assert.doesNotMatch(page, /#logout/)
})

test('the sync features section exposes a local clipboard switch', () => {
  assert.match(page, /clipboardSyncEnabled/)
  assert.match(page, /saveDesktopSettings\(\{ \.\.\.desktopSettings\.value, clipboardSyncEnabled: Boolean\(enabled\) \}\)/)
  assert.match(page, /<MSwitch :model-value="Boolean\(desktopSettings\.clipboardSyncEnabled\)"/)
})

test('the Core Web UI target is separately editable, remembered, HTTPS-only, and opened in the system browser', () => {
  assert.match(page, /coreTargetTitle/)
  assert.match(page, /<MFieldItem v-model="coreHostDraft"/)
  assert.match(page, /<MFieldItem v-model="corePortDraft"[^>]*type="number" min="1" max="65535"/)
  assert.match(page, /writeCoreTarget\(localStorage, coreHostDraft\.value, corePortDraft\.value(?:, path)?\)/)
  assert.match(page, /props\.actions\.openUrl\(url\)/)
  assert.match(page, /@click="openCoreTarget\('\/'\)"/, 'the main action supplies its allowlisted root path instead of forwarding MouseEvent')
  assert.match(page, /@click="openCoreTarget\('\/password'\)"/, 'the account action supplies its allowlisted password path')
  const coreBlock = page.slice(page.indexOf('<MSection :title="t.sidebar.coreTargetTitle">'), page.indexOf('<MSection :title="t.sidebar.softwareUpdate">'))
  assert.equal((coreBlock.match(/<MGroup>/g) || []).length, 2, 'the standalone fields and browser action each have a compact group')
  const launch = coreBlock.slice(coreBlock.indexOf('<MItem wrap'), coreBlock.indexOf('</MGroup>', coreBlock.indexOf('<MItem wrap')))
  assert.doesNotMatch(launch, /PanelWebHost|webui-navigate|fetch\(|invoke\(/)
  const target = readFileSync(new URL('../composables/coreTarget.js', import.meta.url), 'utf8')
  assert.ok(target.includes("parsed.hostname.includes(':')"))
  assert.match(target, /return `https:\/\/\$\{hostname\}:\$\{numericPort\}\$\{path\}`/)
  assert.doesNotMatch(target, /token|cookie|proxy/i)
  assert.doesNotMatch(target, /WebviewWindow|create_webview_window/)
})

test('the target form remains reachable from Panel Settings when this machine has no usable local Core', () => {
  const shell = readFileSync(new URL('./SidebarMenu.vue', import.meta.url), 'utf8')
  const router = readFileSync(new URL('../composables/useRouter.js', import.meta.url), 'utf8')
  const availability = readFileSync(new URL('../composables/panelAvailability.js', import.meta.url), 'utf8')
  assert.match(shell, /NEEDS_NO_HOST = new Set\(\[[^\]]*ROUTES\.PANEL_SETTINGS/)
  assert.match(shell, /offlineOverlayFor\(hostUnusable\.value, router\.currentRoute\.value, NEEDS_NO_HOST\)/)
  assert.match(availability, /offlineOverlayFor = \(hostUnusable, route, needsNoHost\) => hostUnusable && !needsNoHost\.has\(route\)/)
  assert.match(router, /\[ROUTES\.PANEL_SETTINGS\]: \{ rail: 'settings', list: false \}/)
  assert.match(shell, /openExternal: \(u\) => openExternalUrl\(u\)/)
})

test('the saved target opens directly from panel preferences instead of consulting the local Core', () => {
  const shell = readFileSync(new URL('./SidebarMenu.vue', import.meta.url), 'utf8')
  const target = readFileSync(new URL('../composables/coreTarget.js', import.meta.url), 'utf8')
  assert.match(shell, /router\.navigate\(\{ overview: ROUTES\.HOME, 'online-mode': ROUTES\.ONLINE_MODE, settings: ROUTES\.PANEL_SETTINGS/)
  assert.match(shell, /openExternal: \(u\) => openExternalUrl\(u\)/)
  assert.match(page, /coreTargetOpenTitle/)
  assert.match(page, /coreTargetInvalidHost/)
  assert.match(target, /foundation\.core-webui-target\.v1/)
  assert.doesNotMatch(page.slice(page.indexOf('<MSection :title="t.sidebar.coreTargetTitle">'), page.indexOf('<MSection :title="t.sidebar.softwareUpdate">')), /sunshine\.getUrl|sunshine\.getProxyUrl|probeHost|hostConn/)
})
