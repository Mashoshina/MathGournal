<script setup>
/* Страница редактора */
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import EditorCover from '@/components/common/EditorCover.vue'
import TasksContent from '@/components/modules/editor_page/TasksContent.vue'
import ManuscriptContent from '@/components/modules/editor_page/ManuscriptContent.vue'
import { authState } from '@/stores/auth'

const route = useRoute()
const router = useRouter()

const activeSection = computed(() => {
  if (route.name === 'editor-manuscripts') return 'manuscripts'
  if (route.name === 'editor-analytics') return 'analytics'
  return 'tasks'
})

const currentUserId = computed(() => authState.user?.id || '')

function goHome() {
  router.push({ name: 'home' })
}

function goToSection(section) {
  const routeNames = {
    tasks: 'editor-tasks',
    manuscripts: 'editor-manuscripts',
    analytics: 'editor-analytics',
  }

  const name = routeNames[section]
  if (name) router.push({ name })
}

function openManuscript(manuscript) {
  const section = activeSection.value === 'manuscripts' ? 'manuscripts' : 'tasks'
  const routeName = section === 'manuscripts' ? 'editor-manuscript-list-item' : 'editor-manuscript'

  router.push({
    name: routeName,
    params: { manuscriptTitle: manuscript.manusc_title },
  })
}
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
      <TasksContent
        v-if="activeSection === 'tasks'"
        :current-user-id="currentUserId"
        @open="openManuscript"
      />

      <ManuscriptContent
        v-else-if="activeSection === 'manuscripts'"
        :current-user-id="currentUserId"
        @open="openManuscript"
      />

      <section v-else class="content-container">
        <h2 class="text-h2">Аналитика</h2>
        <p class="basic-text">Этот раздел пока находится в разработке.</p>
      </section>
    </div>
  </main>
</template>

<style scoped>
.editor-page-content {
  position: relative;
  z-index: 1;
  margin-top: -180px;
}
</style>
