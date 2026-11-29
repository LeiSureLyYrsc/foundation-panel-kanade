export const DEFAULT_CORE_TARGET = Object.freeze({ host: 'localhost', port: 47990 })
const CORE_PATHS = new Set(['/', '/password'])

/** Build the HTTPS Web UI address without accepting a scheme, credentials, path, or port in the host field. */
export function coreWebUiUrl(host, port, path = '/') {
  const input = String(host ?? '').trim()
  if (!input || /[\s/?#@\\%]/.test(input)) throw new TypeError('invalid-host')

  const portText = String(port ?? '').trim()
  if (!/^\d{1,5}$/.test(portText)) throw new TypeError('invalid-port')
  const numericPort = Number(portText)
  if (!Number.isInteger(numericPort) || numericPort < 1 || numericPort > 65535) throw new TypeError('invalid-port')
  if (!CORE_PATHS.has(path)) throw new TypeError('invalid-path')

  // A bare IPv6 literal needs brackets in a URL. A host field is not allowed to
  // include its own port: the management port has its own field below.
  let authority = input
  if (input.startsWith('[') || input.endsWith(']')) {
    if (!input.startsWith('[') || !input.endsWith(']')) throw new TypeError('invalid-host')
  } else if (input.includes(':')) {
    authority = `[${input}]`
  }

  let parsed
  try {
    parsed = new URL(`https://${authority}/`)
  } catch {
    throw new TypeError('invalid-host')
  }
  if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password || parsed.port || parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new TypeError('invalid-host')
  }

  const hostname = parsed.hostname.includes(':') ? `[${parsed.hostname.replace(/^\[|\]$/g, '')}]` : parsed.hostname
  return `https://${hostname}:${numericPort}${path}`
}

export function readCoreTarget(storage) {
  try {
    const value = JSON.parse(storage?.getItem('foundation.core-webui-target.v1') || 'null')
    if (!value || typeof value !== 'object') return { ...DEFAULT_CORE_TARGET }
    // Reuse the URL validator; corrupt or older preferences quietly fall back.
    coreWebUiUrl(value.host, value.port)
    return { host: String(value.host).trim(), port: Number(value.port) }
  } catch {
    return { ...DEFAULT_CORE_TARGET }
  }
}

export function writeCoreTarget(storage, host, port, path = '/') {
  const url = coreWebUiUrl(host, port, path)
  const target = { host: String(host).trim(), port: Number(port) }
  try { storage?.setItem('foundation.core-webui-target.v1', JSON.stringify(target)) } catch { /* the current window still uses the chosen target */ }
  return { target, url }
}
