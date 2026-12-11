<script setup>
import { computed, ref } from 'vue'

import CurentInvitesModule from './CurentInvitesModule.vue'
import DeclinedInvitesModule from './DeclinedInvitesModule.vue'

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
const activeMode = ref('current')

function idsFrom(value) {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => (item && typeof item === 'object' ? item.id : item))
    .filter((id) => id !== undefined && id !== null && id !== '')
    .map(String)
}

const currentInvites = computed(() => {
  const reviewerId = String(props.currentUserId)

  return props.manuscripts.filter((manuscript) =>
    idsFrom(manuscript.reviewers_invited).includes(reviewerId),
  )
})

const declinedInvites = computed(() => {
  const reviewerId = String(props.currentUserId)

  return props.manuscripts.filter((manuscript) =>
    idsFrom(manuscript.reviewers_declined).includes(reviewerId),
  )
})

function openManuscript(payload) {
  emit('open', payload)
}
</script>

<template>
  <section class="content-block-vertical">
    <nav class="content-block-horizontal" aria-label="Типы приглашений">
      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeMode === 'current'"
        @click="activeMode = 'current'"
      >
        <span class="basic-text-bold">Текущие приглашения</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeMode === 'declined'"
        @click="activeMode = 'declined'"
      >
        <span class="basic-text-bold">Отклонённые</span>
      </button>
    </nav>

    <CurentInvitesModule
      v-if="activeMode === 'current'"
      :manuscripts="currentInvites"
      :current-user-id="currentUserId"
      @open="openManuscript"
    />

    <DeclinedInvitesModule
      v-else
      :manuscripts="declinedInvites"
      :current-user-id="currentUserId"
      @open="openManuscript"
    />
  </section>
</template>
