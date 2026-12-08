<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import ManuscriptHistoryModule from '@/components/modules/ManuscriptHistoryModule.vue'
import ManuscriptChangeContentModule from './ManuscriptChangeContentModule.vue'
import ManuscriptContentModule from './ManuscriptContentModule.vue'
import ManuscriptReviewsModule from './ManuscriptReviewsModule.vue'

const props = defineProps({
  manuscript: { type: Object, required: true },
  currentUserId: { type: String, required: true },
})

const emit = defineEmits(['updated'])

const route = useRoute()
const router = useRouter()
const activeTab = ref('overview')
const manuscript = ref(props.manuscript)
const isEditing = ref(route.name?.endsWith('-change'))

watch(
  () => props.manuscript,
  (value) => {
    manuscript.value = value
  },
)

watch(
  () => route.name,
  (name) => {
    isEditing.value = name?.endsWith('-change')
  },
)

function manuscriptRoute(name, value = manuscript.value) {
  const section = route.path.startsWith('/editor/manuscripts') ? 'manuscripts' : 'tasks'

  return {
    name,
    params: {
      section,
      manuscriptTitle: value.manusc_title,
    },
  }
}

function startEditing() {
  router.push(manuscriptRoute('editor-manuscript-change'))
}

function cancelEditing() {
  router.push(manuscriptRoute('editor-manuscript'))
}

function updateManuscript(value) {
  manuscript.value = value
  isEditing.value = false
  emit('updated', value)
  router.replace(manuscriptRoute('editor-manuscript', value))
}
</script>

<template>
  <section class="content-block-vertical">
    <nav class="content-block-horizontal" aria-label="Разделы рукописи">
      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeTab === 'overview'"
        @click="activeTab = 'overview'"
      >
        <span class="basic-text-bold">Обзор</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeTab === 'reviews'"
        @click="activeTab = 'reviews'"
      >
        <span class="basic-text-bold">Рецензии</span>
      </button>

      <button
        type="button"
        class="navigation-small"
        :aria-pressed="activeTab === 'history'"
        @click="activeTab = 'history'"
      >
        <span class="basic-text-bold">История</span>
      </button>
    </nav>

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

    <ManuscriptReviewsModule
      v-else-if="activeTab === 'reviews'"
      :manuscript="manuscript"
      :current-user-id="currentUserId"
      @updated="updateManuscript"
    />

    <ManuscriptHistoryModule v-else :manuscript="manuscript" />
  </section>
</template>
