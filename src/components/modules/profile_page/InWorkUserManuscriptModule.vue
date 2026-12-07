<script setup>
/* Модуль просмотра рукописи, находящейся в работе, на странице пользователя */
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import ManuscriptContentModule from './ManuscriptContentModule.vue'
import ManuscriptChangeContentModule from './ManuscriptChangeContentModule.vue'
import ManuscriptsReviewsModule from './ManuscriptsReviewsModule.vue'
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

const emit = defineEmits(['updated'])

const route = useRoute()
const router = useRouter()

const activeTab = ref('overview')
const manuscript = ref(props.manuscript)

const isEditing = computed(() => route.name === 'user-profile-manuscript-change')

function manuscriptRoute(name, manuscriptData = manuscript.value) {
  return {
    name,
    params: { manuscriptTitle: manuscriptData.manusc_title },
  }
}

function startEditing() {
  router.push(manuscriptRoute('user-profile-manuscript-change'))
}

function cancelEditing() {
  router.push(manuscriptRoute('user-profile-manuscript'))
}

function updateManuscript(updatedManuscript) {
  manuscript.value = updatedManuscript
  emit('updated', updatedManuscript)

  router.replace(manuscriptRoute('user-profile-manuscript', updatedManuscript))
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
      @cancel="cancelEditing"
    />

    <ManuscriptContentModule
      v-else-if="activeTab === 'overview'"
      :manuscript="manuscript"
      :current-user-id="currentUserId"
      @edit="startEditing"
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
