import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, ROUTES } from './useRouter.js'

const THEME_KEY = 'sunshine-theme'

const postTheme = (theme) => {
  document.querySelectorAll('iframe').forEach((iframe) => {
    try { iframe.contentWindow?.postMessage({ type: 'theme-sync', theme }, '*') } catch { /* restricted frame */ }
  })
}

export function useSidebarState() {
  const router = useRouter()
  const isCollapsed = ref(false)
  const themeMode = ref('system')
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
  const isMaximized = ref(false)
  const isAdmin = ref(true)
  const currentVersion = ref('0.0.0')
  const theme = () => (themeMode.value === 'system' ? (systemTheme.matches ? 'dark' : 'light') : themeMode.value)
  const setTheme = (mode) => {
    if (!['light', 'dark', 'system'].includes(mode)) return
    themeMode.value = mode
    document.documentElement?.setAttribute('data-bs-theme', theme())
    localStorage.setItem(THEME_KEY, mode)
    document.documentElement.style.colorScheme = theme()
    postTheme(theme())
  }
  const handleSystemTheme = () => { if (themeMode.value === 'system') setTheme('system') }
  const handleMessage = ({ origin, data }) => {
    if ((origin.includes('localhost') || origin.includes('127.0.0.1')) && data?.type === 'request-theme') postTheme(theme())
  }
  onMounted(async () => {
    const saved = localStorage.getItem(THEME_KEY)
    setTheme(['light', 'dark', 'system'].includes(saved) ? saved : 'system')
    systemTheme.addEventListener('change', handleSystemTheme)
    window.addEventListener('message', handleMessage)
    const invoke = async (...args) => (await import('@tauri-apps/api/core')).invoke(...args)
    await Promise.all([
      invoke('is_running_as_admin').then((value) => { isAdmin.value = value }).catch(console.error),
      import('@tauri-apps/api/webviewWindow').then(async ({ getCurrentWebviewWindow }) => { isMaximized.value = await getCurrentWebviewWindow().isMaximized() }).catch(console.error),
      invoke('get_sunshine_version').then((value) => { currentVersion.value = value || 'Unknown' }).catch(() => { currentVersion.value = 'Unknown' }),
    ])
  })
  onUnmounted(() => {
    systemTheme.removeEventListener('change', handleSystemTheme)
    window.removeEventListener('message', handleMessage)
  })
  return {
    isCollapsed, themeMode, isMaximized, isAdmin, currentVersion, router, setTheme,
    toggleCollapse: () => { isCollapsed.value = !isCollapsed.value },
    openVddSettings: () => router.navigate(ROUTES.VDD_SETTINGS),
    openWelcome: () => router.navigate(ROUTES.WELCOME),
    openWebStream: () => router.navigate(ROUTES.WEB_STREAM),
    openAiAssistant: () => router.navigate(ROUTES.AI_ASSISTANT),
    openControllers: () => router.navigate(ROUTES.GAMEPAD),
    openRtxHdr: () => router.navigate(ROUTES.HDR_ENHANCED),
  }
}
