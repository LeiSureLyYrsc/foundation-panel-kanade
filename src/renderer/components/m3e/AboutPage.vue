<template>
  <MPage :title="T.title" :locale="locale">
    <MSection :title="PRODUCT.name">
      <MGroup>
        <MItem icon="info" :title="T.version" :text="currentVersion" />
        <MItem v-for="row in rows" :key="row.id" icon="build" :title="row.label" :text="row.value" />
      </MGroup>
    </MSection>
    <MSection :title="T.projectTitle"><MGroup>
      <MItem v-for="link in PROJECT_LINKS" :key="link.id" action :icon="link.icon" :title="T.links?.[link.id] || linkDetail(link, locale)" :text="linkDetail(link, locale)" @click="emit('open', resolveLink(link, locale))" />
      <MItem action icon="inventory_2" :title="T.thirdParty" @click="emit('open', NOTICE_URL)" />
    </MGroup></MSection>
    <MSection v-if="consent || errors" :title="E.consentSection"><MGroup>
      <MSwitchItem v-if="errors" :model-value="errors === 'on'" icon="bug_report" :title="E.errorsRow" :text="E.errorsRowText" @update:model-value="(v) => emit('errors', v ? 'on' : 'off')" />
      <MSwitchItem v-if="consent" :model-value="consent === 'on'" icon="query_stats" :title="E.usageRow" :text="E.usageRowText" @update:model-value="(v) => emit('consent', v ? 'on' : 'off')" />
    </MGroup>
      <details v-if="previewLoader" @toggle="loadPreview"><summary>{{ E.previewRow }}</summary><pre v-if="preview">{{ preview }}</pre></details>
    </MSection>
    <MSection v-if="developer.enabled.value"><DeveloperOptions :locale="locale" @open="emit('open-developer')" /></MSection>
  </MPage>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { MPage, MSection, MGroup, MItem, MSwitchItem, aboutTexts, errorTexts, useDeveloperMode } from 'foundation-ui/vue'
import { PRODUCT, PROJECT_LINKS, NOTICE_URL, buildRows, linkDetail, resolveLink } from 'foundation-ui/about'
import DeveloperOptions from './DeveloperOptions.vue'
import { sunshine } from '../../tauri-adapter.js'

const props = defineProps({ currentVersion: String, locale: String, consent: String, errors: String, previewLoader: Function })
const emit = defineEmits(['open', 'consent', 'errors', 'open-developer'])
const T = computed(() => aboutTexts(props.locale))
const E = computed(() => errorTexts(props.locale))
const developer = useDeveloperMode()
const build = ref(null)
const preview = ref('')
async function loadPreview(event) {
  if (!event.target.open) return
  try { preview.value = JSON.stringify(await props.previewLoader(), null, 2) } catch { preview.value = '' }
}
const rows = computed(() => buildRows(build.value, T.value))
onMounted(async () => { try { build.value = await sunshine.getBuildInfo() } catch { /* version is still available */ } })
</script>
