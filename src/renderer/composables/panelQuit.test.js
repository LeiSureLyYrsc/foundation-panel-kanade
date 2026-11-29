import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { ICONS } from 'foundation-ui/icons'
import { flushViewStateBeforeExit, panelQuitTexts } from './panelQuit.js'

const sidebar = readFileSync(new URL('../components/SidebarMenu.vue', import.meta.url), 'utf8')

test('panel-only exit is always in the caption and has an accessible keyboard target', () => {
  assert.match(sidebar, /<template #controls><div class="panel-caption__controls">[\s\S]*?panel-caption__btn--quit/)
  assert.match(sidebar, /<button type="button" class="panel-caption__btn panel-caption__btn--quit"[^>]*:aria-label="quitText\.label"[^>]*:aria-description="quitText\.description"[^>]*@click="quitPanelOnly"/)
  assert.match(sidebar, /<MIcon name="logout" \/><span>\{\{ quitText\.label \}\}<\/span>/)
  assert.ok(ICONS.logout, 'the button uses a local SVG path included in the icon bundle')
  assert.match(sidebar, /\.panel-caption__btn--quit:focus-visible \{[^}]*outline/)
  assert.ok(sidebar.includes('@media (max-width: 700px)') && sidebar.includes('.panel-caption__btn--quit span { display: none; }'), 'narrow windows retain an icon-only, labelled button')
  assert.doesNotMatch(sidebar, /<button[^>]*panel-caption__btn--quit[^>]*v-if|<button[^>]*panel-caption__btn--quit[^>]*v-show/)
})

test('the native panel-only command has no args and remains separate from hiding or stopping Core', () => {
  const handler = sidebar.match(/async function quitPanelOnly\(\) \{([\s\S]*?)\n\}/)?.[1]
  assert.ok(handler)
  assert.match(handler, /await invoke\('quit_panel_only'\)/)
  assert.doesNotMatch(handler, /invoke\(\s*'quit_panel_only'\s*,/)
  assert.doesNotMatch(handler, /restartSunshine|stopAll|quitHost|stop[_A-Z]/i)
  assert.match(sidebar, /class="panel-caption__btn panel-caption__btn--close"[^>]*data-panel-hide @click="hidePanel"/, 'the existing X still hides to tray')
  assert.match(panelQuitTexts('en').description, /Exit only the panel; any active stream will keep running\./)
})

test('panel startup and exit have no implicit Core start or stop action', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
  const desktopSettings = read('../../../src-tauri/src/desktop_settings.rs')
  const desktopSettingsUi = read('../desktop/composables/useDesktopSettings.js')
  const command = read('../../../src-tauri/src/commands.rs')
  const app = read('../../../src-tauri/src/app.rs')
  assert.doesNotMatch(desktopSettings, /auto_start_sunshine|ensure_sunshine_started_async|ensure_sunshine_started\(/)
  assert.doesNotMatch(desktopSettingsUi, /autoStartSunshine/)
  assert.doesNotMatch(read('../components/m3e/PanelOptions.vue'), /autoStartSunshine/)
  assert.doesNotMatch(read('../desktop/views/SettingsView.vue'), /autoStartSunshine/)
  const quit = command.match(/pub fn quit_panel_only\([\s\S]*?\n\}/)?.[0]
  assert.ok(quit)
  assert.match(quit, /\.exit\(/)
  assert.doesNotMatch(quit, /sunshine|stop_|restart_|control_sunshine/)
  assert.doesNotMatch(app.match(/pub fn shutdown_application[\s\S]*?\n\}/)?.[0] || '', /stop_sunshine|control_sunshine_service/)
})

test('exit text and streaming reassurance are translated in English and Chinese', () => {
  assert.deepEqual(panelQuitTexts('en'), {
    label: 'Quit panel only',
    description: 'Exit only the panel; any active stream will keep running.',
    failed: 'Could not exit the panel.',
  })
  assert.deepEqual(panelQuitTexts('zh'), {
    label: '仅退出面板',
    description: '只退出控制面板，不会结束正在进行的串流。',
    failed: '无法退出面板。',
  })
  assert.equal(panelQuitTexts('fr').label, 'Quit panel only', 'other locales keep a readable English fallback')
})

test('a stalled injected state flush cannot keep panel exit waiting forever', async () => {
  let expire
  let cancelled
  const pending = flushViewStateBeforeExit(() => new Promise(() => {}), 200, {
    schedule: (callback, delay) => { assert.equal(delay, 200); expire = callback; return 9 },
    cancel: (id) => { cancelled = id },
  })
  assert.equal(typeof expire, 'function')
  expire()
  assert.equal(await pending, false, 'the flush wait reports that its bound expired even when its IPC promise never settles')
  assert.equal(cancelled, 9)
  assert.equal(await flushViewStateBeforeExit(() => { throw new Error('bridge unavailable') }, 10), false)
  assert.equal(await flushViewStateBeforeExit(async () => {}), true, 'a resolved flush completes before the bound')
})
