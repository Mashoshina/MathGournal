<script setup>
import { ref } from 'vue'
import ManuscriptContentModule from './ManuscriptContentModule.vue'
import ManuscriptChangeContentModule from './ManuscriptChangeContentModule.vue'
import ManuscriptsReviewsModule from './ManuscriptsReviewsModule.vue'
import ManuscriptHistoryModule from '@/components/modules/ManuscriptHistoryModule.vue'

const props = defineProps({
  manuscript: { type: Object, required: true },
  currentUserId: { type: String, required: true },
})

const activeTab = ref('overview')
const isEditing = ref(false)
const manuscript = ref(props.manuscript)

function updateManuscript(updatedManuscript) {
  manuscript.value = updatedManuscript
  isEditing.value = false
}
</script>

<template>
  <div class="content-block-vertical">
    <div class="content-block-horizontal">
      <button class="navigation-small" type="button" @click="activeTab = 'overview'">
        <span class="basic-text-bold">Обзор</span>
      </button>
      <button class="navigation-small" type="button" @click="activeTab = 'reviews'">
        <span class="basic-text-bold">Рецензии</span>
      </button>
      <button class="navigation-small" type="button" @click="activeTab = 'history'">
        <span class="basic-text-bold">История</span>
      </button>
    </div>

    <ManuscriptChangeContentModule
      v-if="activeTab === 'overview' && isEditing"
      :manuscript="manuscript"
      :current-user-id="currentUserId"
      @saved="updateManuscript"
      @cancel="isEditing = false"
    />
    <ManuscriptContentModule
      v-else-if="activeTab === 'overview'"
      :manuscript="manuscript"
      :current-user-id="currentUserId"
      @edit="isEditing = true"
      @updated="updateManuscript"
    />
    <ManuscriptsReviewsModule
      v-else-if="activeTab === 'reviews'"
      :manuscript="manuscript"
      :current-user-id="currentUserId"
    />
    <ManuscriptHistoryModule v-else :manuscript="manuscript" />
  </div>
</template>
