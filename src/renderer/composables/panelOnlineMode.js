import { expireKanadeOnlineState, readKanadeOnlineState } from '../ctxmenu/kanadeOnlineMode.js'

/** Read the local Core's versioned projection; failures never become an online state. */
export function createPanelOnlineMode({ read, publish, now = Date.now, repeat = setInterval, stop = clearInterval }) {
  let disposed = false
  let busy = false
  let state = null
  const publishState = (readComplete = false) => publish(state, busy, readComplete)

  async function refresh() {
    if (disposed || busy) return
    busy = true
    publishState()
    let raw = null
    try { raw = await read() } catch { /* an old or disconnected Core is unavailable, never online */ }
    if (disposed) return
    state = readKanadeOnlineState(raw, { now: now() })
    busy = false
    publishState(true)
  }

  function checkAge() {
    if (disposed || !state) return
    const next = expireKanadeOnlineState(state, now())
    if (next !== state) { state = next; publishState() }
  }

  const timer = repeat(checkAge, 1000)
  return { refresh, checkAge, dispose() { disposed = true; stop(timer) } }
}
