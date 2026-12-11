<script setup>
import { ref } from 'vue'

import ManuscriptContentModule from './ManuscriptContentModule.vue'
import ReviewsModule from './ReviewsModule.vue'
import ManuscriptHistoryModule from '@/components/modules/ManuscriptHistoryModule.vue'

const props = defineProps({
  manuscript: {
    type: Object,
    required: true,
  },
  currentUserId: {
    type: String,
    required: true,
  },
})

const activeMode = ref('overview')
const manuscriptData = ref({ ...props.manuscript })

function updateManuscript(value) {
  manuscriptData.value = value
}
</script>

<template>
  <section class="content-block-vertical">
    <nav class="content-block-horizontal" aria-label="Разделы рукописи">
      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeMode === 'overview'"
        @click="activeMode = 'overview'"
      >
        <span class="basic-text-bold">Обзор</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeMode === 'reviews'"
        @click="activeMode = 'reviews'"
      >
        <span class="basic-text-bold">Рецензии</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeMode === 'history'"
        @click="activeMode = 'history'"
      >
        <span class="basic-text-bold">История</span>
      </button>
    </nav>

    <ManuscriptContentModule
      v-if="activeMode === 'overview'"
      :manuscript="manuscriptData"
      :current-user-id="currentUserId"
      @updated="updateManuscript"
    />

    <ReviewsModule
      v-else-if="activeMode === 'reviews'"
      :manuscript="manuscriptData"
      :current-user-id="currentUserId"
    />

    <ManuscriptHistoryModule v-else :manuscript="manuscriptData" />
  </section>
</template>
