<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { getManuscripts } from '@/api/gournalApi'
import EditorCover from '@/components/common/EditorCover.vue'
import InWorkEditorManuscriptModule from '@/components/modules/editor_page/InWorkEditorManuscriptModule.vue'
import DeclinedManuscriptModule from '@/components/modules/DeclinedManuscriptModule.vue'
import PublishedManuscriptModule from '@/components/modules/PublishedManuscriptModule.vue'
import { authState } from '@/stores/auth'

const route = useRoute()
const router = useRouter()

const manuscript = ref(null)
const isLoading = ref(true)
const loadError = ref('')

const currentUserId = computed(() => String(authState.user?.id || ''))

const manuscriptTitle = computed(() => {
  const title = route.params.manuscriptTitle
  return Array.isArray(title) ? title[0] : String(title || '')
})

// Имена маршрутов разделяют адреса просмотра из разделов задач и рукописей.
const activeSection = computed(() => {
  if (
    route.name === 'editor-manuscript-list-item' ||
    route.name === 'editor-manuscript-list-item-change'
  ) {
    return 'manuscripts'
  }

  return 'tasks'
})

async function loadManuscript() {
  const requestedTitle = manuscriptTitle.value

  manuscript.value = null
  loadError.value = ''

  if (!requestedTitle) {
    loadError.value = 'В адресе страницы не указано название рукописи.'
    isLoading.value = false
    return
  }

  isLoading.value = true

  try {
    const { data } = await getManuscripts()
    const manuscripts = Array.isArray(data) ? data : []

    // Если маршрут сменился во время запроса, не используем старый результат.
    if (requestedTitle !== manuscriptTitle.value) return

    manuscript.value = manuscripts.find((item) => item.manusc_title === requestedTitle) || null

    if (!manuscript.value) {
      loadError.value = `Рукопись «${requestedTitle}» не найдена.`
    }
  } catch (error) {
    loadError.value =
      error.response?.data?.message || error.message || 'Не удалось загрузить рукопись.'
  } finally {
    if (requestedTitle === manuscriptTitle.value) {
      isLoading.value = false
    }
  }
}

function goHome() {
  router.push({ name: 'home' })
}

function goToSection(section) {
  const routeNames = {
    tasks: 'editor-tasks',
    manuscripts: 'editor-manuscripts',
    analytics: 'editor-analytics',
  }

  const routeName = routeNames[section]
  if (routeName) router.push({ name: routeName })
}

watch(manuscriptTitle, loadManuscript)
onMounted(loadManuscript)
</script>

<template>
  <main class="reviewer-editor-page-body">
    <EditorCover
      :active-section="activeSection"
      @home="goHome"
      @tasks="goToSection('tasks')"
      @manuscripts="goToSection('manuscripts')"
      @analytics="goToSection('analytics')"
    />

    <div class="content-container" style="margin-top: -180px">
      <p v-if="isLoading" class="basic-text" role="status">Загрузка рукописи...</p>

      <p v-else-if="loadError" class="basic-text" role="alert">
        {{ loadError }}
      </p>

      <template v-else-if="manuscript">
        <InWorkEditorManuscriptModule
          v-if="manuscript.manusc_state === 'in_work'"
          :key="`in-work-${manuscript.id}`"
          :manuscript="manuscript"
          :current-user-id="currentUserId"
        />

        <DeclinedManuscriptModule
          v-else-if="manuscript.manusc_state === 'declined'"
          :key="`declined-${manuscript.id}`"
          :manuscript="manuscript"
          :current-user-id="currentUserId"
          mode="editor"
        />

        <PublishedManuscriptModule
          v-else-if="manuscript.manusc_state === 'publish'"
          :key="`published-${manuscript.id}`"
          :manuscript="manuscript"
          :current-user-id="currentUserId"
          mode="editor"
        />

        <p v-else class="basic-text" role="alert">
          Для этой рукописи не найден подходящий режим отображения.
        </p>
      </template>
    </div>
  </main>
</template>

<style scoped>
.editor-manuscript-content {
  position: relative;
  z-index: 1;
  margin-top: -180px;
}
</style>
