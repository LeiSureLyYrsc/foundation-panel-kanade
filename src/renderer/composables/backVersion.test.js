import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createJumpHistory } from '../../../node_modules/foundation-ui/src/nav/jumpHistory.js'

// the version in the caption bar, the update notice and the global back, as the panel wires them (the shell needs the bundler: its wiring is read from the source)
const sidebar = readFileSync(new URL('../components/SidebarMenu.vue', import.meta.url), 'utf8')

test('the caption bar carries the back button, the version and the update line; the chip is the scene\'s', () => {
  assert.match(sidebar, /<template v-if="backButton" #back><MCaptionBack :page="backPage"/)
  assert.match(sidebar, /<template #version><MCaptionVersion :version="currentVersion" :build="buildInfo"[^>]*@copied="onVersionCopied"/)
  assert.match(sidebar, /<MScene :nav="nav" :caption-height="48" :jumps="jumps" :chip="backChip"/)
  assert.match(sidebar, /<template #back-chip><MBackChip :page="backPage"/)
  assert.match(sidebar, /build info.*|sunshine\.getBuildInfo\(\)/)
})
test('the shell has no update badge, sheet or check action', () => {
  assert.doesNotMatch(sidebar, /UpdateDialog|UpdateDownloadChip|open-update|check-update|notice\.value\.dot/)
})
test('the jumps: pages and tiles open as jumps, the rail and the list rows do not', () => {
  for (const fn of ['goDiagnosticsPlace', 'goDoctorTarget', 'openDestination', 'onUnifiedChoose', 'onPendingGo']) assert.match(sidebar, new RegExp(`const ${fn} = \\([^)]*\\) => jumps\\.jump\\(\\(\\) => \\{`), fn)
  assert.match(sidebar, /const openDoctor = \(\) => jumps\.jump\(\(\) => router\.navigate\(ROUTES\.DOCTOR/)
  assert.match(sidebar, /@open-network="jumpConfig\(\{ tab: 'network' \}\)"/)
  const onRail = sidebar.slice(sidebar.indexOf('const onRail = '), sidebar.indexOf('const onSearch = '))
  assert.doesNotMatch(onRail, /jumps\./, 'the rail is the person\'s move')
  const onList = sidebar.split('\n').find((l) => l.startsWith('const onListNavigate'))
  assert.doesNotMatch(onList, /jumps\./)
  // a place is restored through the panel's own openers: a Web page also needs its frame told
  assert.match(sidebar, /const restorePlace = \(place\) => \{[\s\S]*?openConfig\(place\.params[\s\S]*?emit\('webui-navigate', path\)[\s\S]*?router\.navigate\(place\.id, place\.params\)/)
})
test('the search is its icon when the version leaves it no room (measured), so the bar never cuts the field', () => {
  assert.match(sidebar, /:compact="compactSearch \|\| caption\.tight\.value"/)
  assert.match(sidebar, /const caption = useCaptionRoom\(\)/)
})
test('the panel scenario: 体检 → 网络 → back lands on 体检 with its token', () => {
  const at = { value: { id: 'doctor', params: { autostart: 17 }, rail: 'system' } }
  const h = createJumpHistory({ locate: () => at.value, restore: (p) => { at.value = p } })
  h.jump(() => { at.value = { id: 'web-config', params: { tab: 'network' }, rail: 'config' } })
  assert.equal(h.canBack.value, true)
  h.back()
  assert.deepEqual(at.value, { id: 'doctor', params: { autostart: 17 }, rail: 'system' })
})
