// Keep the panel-only exit copy local to the shell action. Other desktop
// locales fall back to English through their usual UI language choice.
export function panelQuitTexts(locale) {
  return /^zh/i.test(String(locale || ''))
    ? {
        label: '仅退出面板',
        description: '只退出控制面板，不会结束正在进行的串流。',
        failed: '无法退出面板。',
      }
    : {
        label: 'Quit panel only',
        description: 'Exit only the panel; any active stream will keep running.',
        failed: 'Could not exit the panel.',
      }
}

/** Flush the last view snapshot, but never let a stalled native IPC block exit. */
export async function flushViewStateBeforeExit(flush, timeoutMs = 200, { schedule = setTimeout, cancel = clearTimeout } = {}) {
  if (typeof flush !== 'function') return false
  let timer
  try {
    return await Promise.race([
      Promise.resolve().then(flush).then(() => true),
      new Promise((resolve) => { timer = schedule(() => resolve(false), timeoutMs) }),
    ])
  } catch {
    return false
  } finally {
    if (timer) cancel(timer)
  }
}
