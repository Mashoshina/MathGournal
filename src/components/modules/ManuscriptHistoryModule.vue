<script setup>
import { computed } from 'vue'

const props = defineProps({
  manuscript: { type: Object, required: true },
})

const eventsByVersion = computed(() => {
  const groups = new Map()

  for (const event of props.manuscript.events || []) {
    const version = event.version ?? 1
    if (!groups.has(version)) groups.set(version, [])
    groups.get(version).push(event)
  }

  return [...groups.entries()].sort(([a], [b]) => Number(a) - Number(b))
})
</script>

<template>
  <div class="content-block-vertical">
    <section
      v-for="[version, events] in eventsByVersion"
      :key="version"
      class="content-block-vertical"
    >
      <span class="text-h2">Версия {{ version }}</span>
      <table>
        <tbody>
          <tr v-for="(event, index) in events" :key="`${version}-${index}`">
            <td class="basic-text">{{ event.event }}</td>
            <td class="basic-text">{{ event.user }}</td>
            <td class="basic-text">{{ event.date }}</td>
          </tr>
        </tbody>
      </table>
    </section>
    <span v-if="eventsByVersion.length === 0" class="basic-text">История пока пуста.</span>
  </div>
</template>
