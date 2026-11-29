import test from 'node:test'
import assert from 'node:assert/strict'
import { coreWebUiUrl, readCoreTarget, writeCoreTarget, DEFAULT_CORE_TARGET } from './coreTarget.js'

function memoryStorage(initial = null) {
  const data = new Map(initial ? [['foundation.core-webui-target.v1', initial]] : [])
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  }
}

test('Core target always uses the selected HTTPS host and management port', () => {
  assert.equal(coreWebUiUrl(' core.example.test ', '47990'), 'https://core.example.test:47990/')
  assert.equal(coreWebUiUrl('core.example.test', 47990, '/password'), 'https://core.example.test:47990/password')
  assert.equal(coreWebUiUrl('192.168.1.20', 7443), 'https://192.168.1.20:7443/')
  assert.equal(coreWebUiUrl('2001:db8::20', 47990), 'https://[2001:db8::20]:47990/')
  assert.equal(coreWebUiUrl('[::1]', 47990), 'https://[::1]:47990/')
})

test('host field rejects schemes, credentials, paths, query strings, and embedded ports', () => {
  for (const host of ['', 'https://core.example.test', 'user@core.example.test', 'core.example.test/path', 'core.example.test?x=1', 'core.example.test:47990', '[::1]:47990', 'bad host', 'core%2eexample.test']) {
    assert.throws(() => coreWebUiUrl(host, 47990), { message: 'invalid-host' }, host)
  }
  for (const port of ['', '0', '-1', '65536', '47.9', 'https']) {
    assert.throws(() => coreWebUiUrl('localhost', port), { message: 'invalid-port' }, String(port))
  }
  assert.throws(() => coreWebUiUrl('localhost', 47990, '/config'), { message: 'invalid-path' })
})

test('the selected host and port are remembered without adding credentials', () => {
  const storage = memoryStorage()
  const result = writeCoreTarget(storage, 'core.example.test', 47990)
  assert.equal(result.url, 'https://core.example.test:47990/')
  assert.deepEqual(readCoreTarget(storage), { host: 'core.example.test', port: 47990 })
  assert.deepEqual(JSON.parse(storage.getItem('foundation.core-webui-target.v1')), { host: 'core.example.test', port: 47990 })
  assert.deepEqual(readCoreTarget(memoryStorage('{bad json')), { ...DEFAULT_CORE_TARGET })
})

test('the default local Core endpoint can be opened directly when the Core is installed elsewhere or is offline', () => {
  assert.deepEqual(DEFAULT_CORE_TARGET, { host: 'localhost', port: 47990 })
  assert.equal(coreWebUiUrl(DEFAULT_CORE_TARGET.host, DEFAULT_CORE_TARGET.port), 'https://localhost:47990/')
})
