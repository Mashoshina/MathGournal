<script setup>
import { onMounted, ref } from 'vue'

import { getLastRealese, getLastVolumes } from '@/api/gournalApi'
import VolumeRealese from '@/components/modules/main_page/VolumeRealese.vue'

const release = ref(null)
const volume = ref(null)
const isLoading = ref(true)
const loadError = ref('')

// Авторизацию и пользователя можно будет передать из общего состояния,
// когда оно будет подключено к приложению.
const isAuthenticated = ref(false)
const currentUserId = ref('')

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
