import { createHash } from 'node:crypto'
import { resolve } from 'node:path'

// foundation-ui 9c810989 predates MTrayPopup's start-page slot. Adapt only its
// two exact Vue sources; the menu still owns the slot's layout, sizing, focus,
// dismissal and touch handling. Fail closed if the locked source ever changes.
const SOURCES = Object.freeze({
  'src/vue/MTrayPopup.vue': {
    hash: '57b7b87aea835072cccd7414a3717a091e6253b0',
    nativeSlot: (source) => /<template v-if="\$slots\['start-page'\]" #start-page>[\s\S]*?<slot name="start-page" :state="state" :token="token" \/>[\s\S]*?<\/template>/.test(source),
    patch(source) {
      const original = '    <MTrayMenu :key="gen" :model="model" :state="state" :edge="edge" :max-height="maxHeight" focus :apply="apply" :sized="onSize" @layout="layout" @act="answer" @close="answer(null)" />'
      return replaceOnce(source, original, `    <MTrayMenu :key="gen" :model="model" :state="state" :edge="edge" :max-height="maxHeight" focus :apply="apply" :sized="onSize" @layout="layout" @act="answer" @close="answer(null)">
      <template v-if="$slots['start-page']" #start-page>
        <slot name="start-page" :state="state" :token="token" />
      </template>
    </MTrayMenu>`)
    },
  },
  'src/vue/MTrayMenu.vue': {
    hash: '7250dc09742c506f498e063a57912e9379dc886f',
    nativeSlot: (source) => source.includes('<slot v-if="nav.current === model.root" name="start-page" />') &&
      source.includes('<slot v-if="name === model.order[0] && !editing" name="start-page" />'),
    patch(source) {
      let output = replaceOnce(source,
        '            </div>\n            <TransitionGroup name="m-tray-row">',
        '            </div>\n            <slot v-if="nav.current === model.root" name="start-page" />\n            <TransitionGroup name="m-tray-row">')
      output = replaceOnce(output,
        '          <div v-for="name in model.order" :key="name" class="m-tray__page" :data-page="name" :inert="name !== nav.current || undefined">',
        '          <div v-for="name in model.order" :key="name" class="m-tray__page" :data-page="name" :inert="name !== nav.current || undefined">\n            <slot v-if="name === model.order[0] && !editing" name="start-page" />')
      return output
    },
  },
})

function replaceOnce(source, before, after) {
  const at = source.indexOf(before)
  if (at < 0 || source.indexOf(before, at + before.length) >= 0) {
    throw new Error('[panel-tray-start-page-compat] expected one exact source anchor')
  }
  return `${source.slice(0, at)}${after}${source.slice(at + before.length)}`
}

function gitBlobHash(source) {
  const body = Buffer.from(source)
  return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex')
}

export function trayStartPageCompat(foundationUi) {
  const files = new Map(Object.entries(SOURCES).map(([relative, spec]) => [resolve(foundationUi, relative), spec]))
  return {
    name: 'panel-tray-start-page-compat',
    enforce: 'pre',
    transform(source, id) {
      // Vue exposes template/script/style blocks as query modules after this
      // whole-file transform; those virtual blocks are not the pinned source.
      if (id.includes('?')) return null
      const normalizedId = id.replaceAll('\\', '/')
      if (!normalizedId.endsWith('/src/vue/MTrayPopup.vue') && !normalizedId.endsWith('/src/vue/MTrayMenu.vue')) return null
      const file = resolve(id.split('?')[0])
      const spec = files.get(file)
      if (!spec) return null

      const actual = gitBlobHash(source)
      if (actual !== spec.hash) {
        if (spec.nativeSlot(source)) return null
        throw new Error(`[panel-tray-start-page-compat] unexpected ${file} source (${actual}); refusing an imprecise rewrite`)
      }
      return { code: spec.patch(source), map: null }
    },
  }
}
