<script setup>
import { ref } from 'vue'

import ReviewsHistoryModule from './ReviewsHistoryModule.vue'
import ForAuthorsModule from './ForAuthorsModule.vue'
import ForEditorsModule from './ForEditorsModule.vue'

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

const activeMode = ref('history')
const manuscriptData = ref({ ...props.manuscript })

function updateManuscript(value) {
  manuscriptData.value = value
}
</script>

<template>
  <section class="content-block-vertical">
    <nav class="content-block-horizontal" aria-label="Разделы рецензии">
      <button
        type="button"
        class="text-button"
        :aria-pressed="activeMode === 'history'"
        @click="activeMode = 'history'"
      >
        <span class="basic-text-bold">История рецензий</span>
      </button>

      <button
        type="button"
        class="text-button"
        :aria-pressed="activeMode === 'authors'"
        @click="activeMode = 'authors'"
      >
        <span class="basic-text-bold">Отправить комментарий для авторов</span>
      </button>

      <button
        type="button"
        class="text-button"
        :aria-pressed="activeMode === 'editors'"
        @click="activeMode = 'editors'"
      >
        <span class="basic-text-bold">Отправить комментарий для редакторов</span>
      </button>
    </nav>

    <ReviewsHistoryModule
      v-if="activeMode === 'history'"
      :manuscript="manuscriptData"
      :current-user-id="currentUserId"
    />

    <ForAuthorsModule
      v-else-if="activeMode === 'authors'"
      :manuscript="manuscriptData"
      :current-user-id="currentUserId"
      @sent="updateManuscript"
    />

    <ForEditorsModule
      v-else
      :manuscript="manuscriptData"
      :current-user-id="currentUserId"
      @sent="updateManuscript"
    />
  </section>
</template>
