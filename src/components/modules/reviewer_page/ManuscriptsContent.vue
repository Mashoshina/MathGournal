<script setup>
import { computed, ref } from 'vue'

import InWorkModule from './InWorkModule.vue'
import PublishedModule from './PublishedModule.vue'
import DeclinedModule from './DeclinedModule.vue'

const props = defineProps({
  manuscripts: {
    type: Array,
    default: () => [],
  },
  currentUserId: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['open'])
const activeMode = ref('in_work')

function idsFrom(value) {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => (item && typeof item === 'object' ? item.id : item))
    .filter((id) => id !== undefined && id !== null && id !== '')
    .map(String)
}

const acceptedManuscripts = computed(() => {
  const reviewerId = String(props.currentUserId)

  return props.manuscripts.filter((manuscript) =>
    idsFrom(manuscript.reviewers_accept).includes(reviewerId),
  )
})

function openManuscript(payload) {
  emit('open', payload)
}
</script>

<template>
  <section class="content-block-vertical">
    <nav class="content-block-horizontal" aria-label="Состояния рукописей">
      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeMode === 'in_work'"
        @click="activeMode = 'in_work'"
      >
        <span class="basic-text-bold">В работе</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeMode === 'published'"
        @click="activeMode = 'published'"
      >
        <span class="basic-text-bold">Опубликованы</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeMode === 'declined'"
        @click="activeMode = 'declined'"
      >
        <span class="basic-text-bold">Отклонены</span>
      </button>
    </nav>

    <InWorkModule
      v-if="activeMode === 'in_work'"
      :manuscripts="acceptedManuscripts"
      :current-user-id="currentUserId"
      @open="openManuscript"
    />

    <PublishedModule
      v-else-if="activeMode === 'published'"
      :manuscripts="acceptedManuscripts"
      :current-user-id="currentUserId"
      @open="openManuscript"
    />

    <DeclinedModule
      v-else
      :manuscripts="acceptedManuscripts"
      :current-user-id="currentUserId"
      @open="openManuscript"
    />
  </section>
</template>
