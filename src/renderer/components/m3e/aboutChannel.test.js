import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8')

test('About reports installed build details without offering an update channel', () => {
  const page = read('./AboutPage.vue')
  assert.match(page, /:text="currentVersion"/)
  assert.match(page, /buildRows\(build\.value/)
  assert.match(page, /sunshine\.getBuildInfo\(\)/)
  const menu = read('../SidebarMenu.vue')
  const about = menu.split('\n').find((line) => line.includes('<AboutPage '))
  assert.match(about, /:current-version="currentVersion"/)
  for (const source of [page, menu, read('../ControlPanelPage.vue')]) {
    assert.doesNotMatch(source, /includePrerelease|update-channel|channel-change|fetchReleaseMetadata/)
  }
})
