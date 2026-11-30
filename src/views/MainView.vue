<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import VueFeather from 'vue-feather'

const releases = ref([])
const volumes = ref([])
const manuscripts = ref([])
const authors = ref([])

/* --- загрузка данных --- */
onMounted(async () => {
  const [releasesRes, volumesRes, manuscriptsRes, authorsRes] = await Promise.all([
    axios.get('http://localhost:3001/releases'),
    axios.get('http://localhost:3001/volumes'),
    axios.get('http://localhost:3001/manuscripts'),
    axios.get('http://localhost:3001/authors'),
  ])

  releases.value = releasesRes.data
  volumes.value = volumesRes.data
  manuscripts.value = manuscriptsRes.data
  authors.value = authorsRes.data
})
/* --- текущий выпуск --- */
const currentRelease = computed(() => {
  if (!currentVolume.value || !releases.value.length) return null

  const volumeReleases = releases.value.filter(
    (r) => currentVolume.value.releasesId.includes(r.relId) && r.stage === 'Опубликовано',
  )
  return volumeReleases[volumeReleases.length - 1] || null
})

/* --- текущий том --- */
const currentVolume = computed(() => {
  if (!volumes.value.length) return null
  const publishedVolumes = volumes.value.filter((v) => v.stage === 'Опубликовано')
  if (!publishedVolumes.length) return null

  return publishedVolumes.sort((a, b) => b.year - a.year || b.volNum - a.volNum)[0]
})

/* --- рукописи текущего выпуска --- */
const releaseManuscripts = computed(() => {
  if (!currentRelease.value) return []

  return currentRelease.value.manuscripts
    .map((id) => manuscripts.value.find((m) => m.manuscriptId === id))
    .filter(Boolean)
})

/* --- группировка --- */
const grouped = computed(() => {
  const g = {}

  releaseManuscripts.value.forEach((m) => {
    if (!g[m.chapter]) g[m.chapter] = []
    g[m.chapter].push(m)
  })

  return g
})

/* --- авторы --- */
const getAuthors = (ids) => {
  return ids
    .map((id) => authors.value.find((a) => a.authorsId === id)?.name)
    .filter(Boolean)
    .join(', ')
}

/* --- разделы текущего выпуска --- */
const releaseChapters = computed(() => {
  return [...new Set(releaseManuscripts.value.map((m) => m.chapter))]
})
</script>

<template>
  <div v-if="currentRelease && currentVolume">
    <!-- ВЫПУСК -->
    <div class="release-header">
      <img src="../assets/footer-logo.png" class="release-cover" />

      <div class="text-blocks">
        <div class="title Lora-family large">Текущий выпуск №{{ currentRelease.relNum }}</div>

        <div class="title Lora-family large">
          {{ currentVolume.year }} | Том
          {{ currentVolume.volNum }}
        </div>

        <div class="title Lora-family big">Разделы в этом выпуске:</div>
        <span v-for="(chapter, index) in releaseChapters" :key="chapter" class="section-text">
          {{ chapter }}
          <span v-if="index !== releaseChapters.length - 1">, </span>
        </span>

        <button class="bright-button main" style="width: fit-content">
          Посмотреть все тома и выпуски <vue-feather type="arrow-right" size="20" />
        </button>
      </div>
    </div>

    <!-- СТАТЬИ -->
    <div v-for="(group, chapter) in grouped" :key="chapter">
      <div class="text-blocks">
        <div class="title Lora-family large">{{ chapter }}</div>

        <div v-for="(m, i) in group" :key="m.id" style="margin: 32px">
          <div>
            {{ i + 1 }}.
            <router-link
              :to="`/manuscripts/view/${m.manuscriptId}`"
              class="hyper-links main manuscripts"
            >
              {{ m.title }}
            </router-link>
          </div>

          <div class="section-text">
            {{ getAuthors(m.authorsId) }}
          </div>

          <div style="margin-top: 8px; padding-bottom: 8px">
            <button class="general-button main">
              Скачать <vue-feather type="download" size="18" />
            </button>
            <button class="general-button main">
              Сохранить <vue-feather type="bookmark" size="18" />
            </button>
          </div>
          <hr style="margin-left: -32px; color: var(--soft-purple)" />
        </div>
      </div>
    </div>
  </div>

  <div v-else>Загрузка...</div>
</template>

<style scoped>
/* --- HEADER ВЫПУСКА --- */
.release-header {
  display: flex;
  gap: var(--spacing-40);
  align-items: flex-start;
  margin-bottom: var(--spacing-40);
}

.release-cover {
  width: 180px;
  height: auto;
  border-radius: var(--radius-md);
  border: var(--strock-sm) solid var(--purple-main);
}

.release-info {
  font-family: var(--font-Biryani);
  font-size: var(--size-bg);
  font-weight: var(--normal-weight);

  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

/* --- РАЗДЕЛЫ --- */
.chapter-block {
  margin-top: 24px;
}

.chapter-title {
  font-family: var(--font-Lora);
  font-size: var(--size-bg);
  font-weight: var(--medium-weight);
  margin-bottom: 12px;
}

/* --- РАЗДЕЛИТЕЛЬ --- */
.divider-line {
  height: 1px;
  background: var(--primary-gray-two);
  margin-top: 12px;
}
</style>
