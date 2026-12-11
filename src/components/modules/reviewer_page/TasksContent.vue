<script setup>
import { computed, ref } from 'vue'

import ToWriteReviewModule from './ToWriteReviewModule.vue'
import SentReviewsModule from './SentReviewsModule.vue'
import AcceptedReviewsModule from './AcceptedReviewsModule.vue'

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
const activeMode = ref('write')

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
    <nav class="content-block-horizontal" aria-label="Задачи рецензента">
      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeMode === 'write'"
        @click="activeMode = 'write'"
      >
        <span class="basic-text-bold">Отправить рецензию</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeMode === 'sent'"
        @click="activeMode = 'sent'"
      >
        <span class="basic-text-bold">Рецензии отправлены</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeMode === 'accepted'"
        @click="activeMode = 'accepted'"
      >
        <span class="basic-text-bold">Рецензии приняты</span>
      </button>
    </nav>

    <ToWriteReviewModule
      v-if="activeMode === 'write'"
      :manuscripts="acceptedManuscripts"
      :current-user-id="currentUserId"
      @open="openManuscript"
    />

    <SentReviewsModule
      v-else-if="activeMode === 'sent'"
      :manuscripts="acceptedManuscripts"
      :current-user-id="currentUserId"
      @open="openManuscript"
    />

    <AcceptedReviewsModule
      v-else
      :manuscripts="acceptedManuscripts"
      :current-user-id="currentUserId"
      @open="openManuscript"
    />
  </section>
</template>
