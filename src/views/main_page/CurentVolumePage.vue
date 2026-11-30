<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { getLastRealese, getLastVolumes } from '@/api/gournalApi'
import VolumeRealese from '@/components/modules/main_page/VolumeRealese.vue'

const router = useRouter()

const release = ref(null)
const volume = ref(null)
const isLoading = ref(true)
const loadError = ref('')

// Авторизацию и пользователя можно будет передать из общего состояния,
// когда оно будет подключено к приложению.
const isAuthenticated = ref(false)
const currentUserId = ref('')

function goHome() {
  router.push('/home')
}

onMounted(async () => {
  try {
    const [latestRelease, latestVolume] = await Promise.all([getLastRealese(), getLastVolumes()])

    release.value = latestRelease
    volume.value = latestVolume
  } catch (error) {
    loadError.value = error.message || 'Не удалось загрузить текущий выпуск и том.'
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <main class="main-page-content-container">
    <nav class="content-block-horizontal breadcrumbs" aria-label="Хлебные крошки">
      <button type="button" class="text-button" @click="goHome">
        <span class="basic-text-bold">Главная страница</span>
      </button>

      <span class="basic-text-bold" aria-hidden="true">&gt;</span>

      <span class="basic-text-bold" aria-current="page">Текущий выпуск</span>
    </nav>

    <span class="text-h2">Текущие выпуск и том</span>

    <span v-if="isLoading" class="basic-text">Загрузка текущего выпуска...</span>

    <span v-else-if="loadError" class="basic-text" role="alert">
      {{ loadError }}
    </span>

    <VolumeRealese
      v-else-if="release && volume"
      :release="release"
      :volume="volume"
      :is-authenticated="isAuthenticated"
      :current-user-id="currentUserId"
    />
  </main>
</template>
