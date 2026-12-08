<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { getManuscripts } from '@/api/gournalApi'
import InWorkEditorManuscriptModule from '@/components/modules/editor_page/InWorkEditorManuscriptModule.vue'
import DeclinedManuscriptModule from '@/components/modules/DeclinedManuscriptModule.vue'
import PublishedManuscriptModule from '@/components/modules/PublishedManuscriptModule.vue'

const route = useRoute()
const router = useRouter()

const manuscript = ref(null)
const isLoading = ref(true)
const loadError = ref('')

const manuscriptTitle = computed(() => {
  const title = route.params.manuscriptTitle
  return Array.isArray(title) ? title[0] : String(title || '')
})

const isManuscriptsSection = computed(() => route.path.startsWith('/editor/manuscripts'))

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

    // Повторная проверка не позволяет показать результат предыдущего URL,
    // если маршрут изменился во время загрузки.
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

function goBackToList() {
  router.push({
    name: isManuscriptsSection.value ? 'editor-manuscripts' : 'editor-tasks',
  })
}

watch(manuscriptTitle, loadManuscript)
onMounted(loadManuscript)
</script>

<template>
  <main class="reviewer-editor-page-body">
    <section class="content-container">
      <button type="button" class="general-button" @click="goBackToList">
        <span class="basic-text-bold">
          {{ isManuscriptsSection ? 'К списку рукописей' : 'К списку задач' }}
        </span>
      </button>

      <p v-if="isLoading" class="basic-text" role="status">Загрузка рукописи...</p>

      <p v-else-if="loadError" class="basic-text" role="alert">
        {{ loadError }}
      </p>

      <template v-if="!isLoading && manuscript">
        <InWorkEditorManuscriptModule
          v-if="manuscript.manusc_state === 'in_work'"
          :key="`in-work-${manuscript.id}`"
          :manuscript="manuscript"
        />

        <DeclinedManuscriptModule
          v-else-if="manuscript.manusc_state === 'declined'"
          :key="`declined-${manuscript.id}`"
          :manuscript="manuscript"
          mode="editor"
        />

        <PublishedManuscriptModule
          v-else-if="manuscript.manusc_state === 'publish'"
          :key="`published-${manuscript.id}`"
          :manuscript="manuscript"
          mode="editor"
        />

        <p v-else class="basic-text" role="alert">
          Для этой рукописи не найден подходящий режим отображения.
        </p>
      </template>
    </section>
  </main>
</template>
