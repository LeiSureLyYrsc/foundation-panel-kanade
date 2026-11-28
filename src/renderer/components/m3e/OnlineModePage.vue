<template>
  <MPage :title="text('panel.title')" :updated="updatedAt" :refreshing="busy" refreshable :locale="String(locale)" @refresh="refresh(true)">
    <MPageLoading v-if="!loaded" :rows="3" />
    <template v-else>
      <MBanner v-if="!state?.data" :tone="state?.presence === 'unsupported' ? 'info' : 'warn'" :icon="state?.presence === 'unsupported' ? 'info' : 'cloud_off'" role="status">
        {{ text(state?.presence === 'unsupported' ? 'presence.unsupported' : state?.presence === 'stale' ? 'presence.stale' : 'presence.unavailable') }}
      </MBanner>
      <p class="online-mode__description">{{ text('panel.description') }}</p>
      <MSection v-if="state?.data" :title="text('panel.statusTitle')">
        <MGroup>
          <MItem v-for="row in rows" :key="row.id" :icon="icons[row.id]" :title="text(`field.${row.id}`)" :value="rowText(row)" />
        </MGroup>
        <MFooter>{{ text('note.per_connection') }}</MFooter>
      </MSection>
      <template v-else>
        <MGroup>
          <MItem icon="wifi_off" :title="text('field.control')" :value="rowText({ id: 'presence', level: state?.presence || 'unavailable' })" />
        </MGroup>
        <MFooter>{{ text('note.absence') }}</MFooter>
      </template>
      <div class="online-mode__actions">
        <MButton variant="tonal" icon="refresh" :loading="busy" :disabled="busy" @click="refresh(true)">{{ text('action.refresh') }}</MButton>
        <MButton icon="pin" @click="openNativePin">{{ text('action.native_pin') }}</MButton>
      </div>
    </template>
  </MPage>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { invoke } from '@tauri-apps/api/core'
import { MBanner, MButton, MFooter, MGroup, MItem, MPage, MPageLoading, MSection, useNotify } from 'foundation-ui/vue'
import { useI18n } from '../../desktop/i18n/index.js'
import { kanadeOnlineActions, kanadeOnlineRows, onlineModeRowText, onlineModeText } from '../../ctxmenu/kanadeOnlineMode.js'
import { createPanelOnlineMode } from '../../composables/panelOnlineMode.js'

const { locale } = useI18n()
const state = ref(null)
const busy = ref(false)
const loaded = ref(false)
const updatedAt = ref(0)
const text = (key) => onlineModeText(locale.value, key)
const rows = computed(() => kanadeOnlineRows(state.value))
const rowText = (row) => onlineModeRowText(locale.value, row)
const icons = { component: 'extension', registration: 'how_to_reg', control: 'cloud_sync', pending: 'mark_email_unread', transport: 'shield', connection: 'vpn_key', pairing: 'devices', streaming: 'cast' }
const reader = createPanelOnlineMode({
  read: () => invoke('panel_online_mode_state'),
  publish: (next, pending, readComplete) => { state.value = next; busy.value = pending; if (!pending) loaded.value = true; if (readComplete) updatedAt.value = Date.now() },
})
const refresh = () => reader.refresh()
const notify = useNotify()
const openNativePin = async () => {
  const action = kanadeOnlineActions({ state: state.value }).find(({ id }) => id === 'native_pin')
  if (!action?.enabled) return
  try { await invoke('open_panel_page', { page: 'pairing' }) } catch { notify.snack(text('action.native_pin_failed')) }
}
onMounted(() => { void refresh() })
onUnmounted(reader.dispose)
</script>

<style>
.online-mode__description { color: var(--md-sys-color-on-surface-variant); margin: 0 0 12px; }
.online-mode__actions { display: flex; flex-wrap: wrap; gap: 8px; padding-block: 12px 20px; }
</style>
