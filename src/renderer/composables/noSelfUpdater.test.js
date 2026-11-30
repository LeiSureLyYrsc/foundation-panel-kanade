import { readFileSync, existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'

const root = new URL('../../../', import.meta.url)
const read = (path) => readFileSync(new URL(path, root), 'utf8')

test('the packaged Panel has no updater CLI, capability, check scheduler or frame IPC', () => {
  const forbidden = /start_update_checker|try_run_updater_helper|check_for_updates|download_update|install_update|native-update-request|repair_installation/
  for (const path of ['src-tauri/src/main.rs', 'src-tauri/src/app.rs', 'src-tauri/build.rs', 'src-tauri/src/install_integrity.rs',
    'src/renderer/components/SunshineFrame.vue', 'src/renderer/composables/nativeBridge.js', 'src/renderer/composables/useSidebarState.js']) {
    assert.doesNotMatch(read(path), forbidden, path)
  }
  for (const path of ['src-tauri/src/update.rs', 'src-tauri/capabilities/main-update.json', 'src-tauri/capabilities/desktop-update.json']) {
    assert.equal(existsSync(new URL(path, root)), false, path)
  }
  assert.doesNotMatch(read('vite.config.js'), /home\/index\.html/)
})

test('the tray and desktop expose no self-update actions; installed-version reads remain', () => {
  for (const path of ['src-tauri/src/tray/actions.rs', 'src-tauri/src/tray/menu.rs', 'src-tauri/src/tray/popup_input.rs',
    'src/renderer/components/SidebarMenu.vue', 'src/renderer/desktop/DesktopApp.vue', 'src/renderer/desktop/views/SettingsView.vue']) {
    assert.doesNotMatch(read(path).split('#[cfg(test)]')[0], /check_update|checkForUpdates|check-update|update-available|updateNotify|UpdateDialog/, path)
  }
  assert.match(read('src/renderer/composables/useSidebarState.js'), /get_sunshine_version/)
  assert.match(read('src/renderer/components/m3e/AboutPage.vue'), /getBuildInfo/)
})
