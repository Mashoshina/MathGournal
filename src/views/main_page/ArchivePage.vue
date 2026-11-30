<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import VueFeather from 'vue-feather'

import { getRealeses, getVolumes } from '@/api/gournalApi'

const router = useRouter()

const archiveYears = ref([])
const isLoading = ref(true)
const loadError = ref('')

const breadcrumbs = [
  { label: 'Главная', to: '/home' },
  { label: 'Архив', to: null },
]

function goBack() {
  router.back()
}

function openVolume(release, volume) {
  const entryLabel = `Том ${release.rel_num}, выпуск ${volume.vol_num}`

  router.push({
    name: 'archive-volume',
    params: {
      releaseId: release.id,
      volumeId: volume.id,
    },
    query: {
      crumbs: JSON.stringify([
        ...breadcrumbs.filter((item) => item.to),
        { label: entryLabel, to: null },
      ]),
    },
  })
}

onMounted(async () => {
  isLoading.value = true
  loadError.value = ''

  try {
    const [{ data: releases }, { data: volumes }] = await Promise.all([getRealeses(), getVolumes()])

    const publishedReleases = releases.filter((release) => release.rel_state === 'publish')
    const publishedVolumes = volumes.filter((volume) => volume.vol_state === 'publish')

    const yearsMap = new Map()

    for (const release of publishedReleases) {
      const year = String(release.rel_year || '').trim()
      if (!year) continue

      const releaseVolumes = publishedVolumes
        .filter(
          (volume) =>
            volume.rel_id === release.id ||
            (Array.isArray(release.vols_id) && release.vols_id.includes(volume.id)),
        )
        .sort((a, b) => Number(b.vol_num) - Number(a.vol_num))

      if (releaseVolumes.length === 0) continue

      if (!yearsMap.has(year)) {
        yearsMap.set(year, [])
      }

      yearsMap.get(year).push({ release, volumes: releaseVolumes })
    }

    archiveYears.value = [...yearsMap.entries()]
      .sort(([yearA], [yearB]) => Number(yearB) - Number(yearA))
      .map(([year, yearReleases]) => ({
        year,
        releases: yearReleases.sort(
          (a, b) => Number(b.release.rel_num) - Number(a.release.rel_num),
        ),
      }))
  } catch (error) {
    loadError.value = error.message || 'Не удалось загрузить архив.'
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <main class="main-page-content-container">
    <button type="button" class="text-button" @click="goBack">
      <VueFeather type="arrow-left" size="18" aria-hidden="true" />
      <span class="basic-text-bold">Назад</span>
    </button>

    <span class="text-h2">Архив</span>

    <span v-if="isLoading" class="basic-text">Загрузка архива...</span>

    <span v-else-if="loadError" class="basic-text" role="alert">
      {{ loadError }}
    </span>

    <span v-else-if="archiveYears.length === 0" class="basic-text">
      В архиве пока нет опубликованных выпусков.
    </span>

    <div v-else class="content-block-vertical">
      <section
        v-for="yearGroup in archiveYears"
        :key="yearGroup.year"
        class="content-block-vertical archive-year"
      >
        <span class="text-h2">{{ yearGroup.year }}</span>

        <ul class="archive-list" style="margin: 0px">
          <template v-for="entry in yearGroup.releases" :key="entry.release.id">
            <li v-for="volume in entry.volumes" :key="`${entry.release.id}-${volume.id}`">
              <button
                type="button"
                class="hyperlinks"
                style="padding: 0; border: 0; background: transparent; cursor: pointer"
                @click="openVolume(entry.release, volume)"
              >
                Том {{ entry.release.rel_num }}, выпуск {{ volume.vol_num }}
              </button>
            </li>
          </template>
        </ul>
      </section>
    </div>
  </main>
</template>

<style scoped>
.breadcrumbs {
  align-items: center;
}

.back-button {
  align-self: flex-start;
}

.archive-year {
  width: 100%;
}

.archive-list {
  margin: 0;
  padding-left: 24px;
}
</style>
