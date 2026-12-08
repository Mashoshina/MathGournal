<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import {
  getRealeses,
  getUsers,
  getVolumes,
  updateManuscript,
  updateUser,
  updateVolume,
} from '@/api/gournalApi'
import {
  fileName,
  formatUserName,
  sectionNames,
  toPublicFileUrl,
} from '@/utils/manuscriptPresentation'

const props = defineProps({
  manuscript: { type: Object, required: true },
  currentUserId: { type: String, required: true },
})

const emit = defineEmits(['edit', 'updated'])
const router = useRouter()

const users = ref([])
const volumes = ref([])
const releases = ref([])
const error = ref('')
const isPublishing = ref(false)
const showPublishForm = ref(false)
const selectedReleaseId = ref('')
const selectedVolumeId = ref('')

const currentUser = computed(() =>
  users.value.find((user) => String(user.id) === String(props.currentUserId)),
)
const isMainEditor = computed(() => currentUser.value?.roles?.includes('main_editor'))

const authors = computed(() =>
  users.value.filter((user) =>
    (props.manuscript.manusc_authors_id || []).some((id) => String(id) === String(user.id)),
  ),
)
const editors = computed(() =>
  users.value.filter((user) =>
    (props.manuscript.editors || []).some((id) => String(id) === String(user.id)),
  ),
)

const availableReleases = computed(() =>
  releases.value.filter((release) => release.rel_state === 'in_work'),
)
const selectedRelease = computed(() =>
  availableReleases.value.find((release) => String(release.id) === selectedReleaseId.value),
)
const availableVolumes = computed(() => {
  if (!selectedRelease.value) return []

  const releaseVolumeIds = new Set((selectedRelease.value.vols_id || []).map(String))
  return volumes.value.filter(
    (volume) => releaseVolumeIds.has(String(volume.id)) && volume.vol_state === 'in_work',
  )
})

const publicationVolume = computed(() =>
  volumes.value.find((volume) =>
    (volume.manuscs_id || []).some((id) => String(id) === String(props.manuscript.id)),
  ),
)
const publicationRelease = computed(() =>
  releases.value.find((release) => String(release.id) === String(publicationVolume.value?.rel_id)),
)

const files = computed(() => [
  ...(props.manuscript.manusc_files || []),
  ...(props.manuscript.manusc_cover_letters || []),
])

function downloadUrl(file) {
  return toPublicFileUrl(file)
}

async function loadRelatedData() {
  try {
    const [{ data: allUsers }, { data: allVolumes }, { data: allReleases }] = await Promise.all([
      getUsers(),
      getVolumes(),
      getRealeses(),
    ])
    users.value = allUsers
    volumes.value = allVolumes
    releases.value = allReleases
  } catch (loadError) {
    error.value = loadError.message || 'Не удалось загрузить связанные сведения.'
  }
}

function participants() {
  const ids = new Set([
    ...(props.manuscript.manusc_authors_id || []),
    ...(props.manuscript.editors || []),
    ...(props.manuscript.reviewers_invited || []),
    ...(props.manuscript.reviewers_accept || []),
    ...(props.manuscript.reviewers_declined || []),
  ])

  return [...ids]
}

async function sendDecisionNotifications(content) {
  const recipients = participants()
  const date = new Date().toISOString().slice(0, 10)

  for (const id of recipients) {
    const user = users.value.find((item) => String(item.id) === String(id))
    if (!user) continue

    await updateUser(user.id, {
      notifs: [
        ...(user.notifs || []),
        {
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          date,
          notific_header: `Принято решение по рукописи ${props.manuscript.manusc_title}`,
          notific_mean: content,
        },
      ],
    })
  }
}

async function publishManuscript() {
  error.value = ''

  if (!selectedRelease.value || !selectedVolumeId.value) {
    error.value = 'Выберите выпуск и том.'
    return
  }

  if (!window.confirm('Опубликовать рукопись в выбранном томе и выпуске?')) return

  isPublishing.value = true

  try {
    const volume = availableVolumes.value.find((item) => String(item.id) === selectedVolumeId.value)
    if (!volume) throw new Error('Выбранный том больше недоступен.')

    const date = new Date().toISOString().slice(0, 10)
    const updatedVolume = {
      ...volume,
      manuscs_id: [...new Set([...(volume.manuscs_id || []), props.manuscript.id])],
    }

    await updateVolume(volume.id, updatedVolume)

    const updatedManuscript = {
      ...props.manuscript,
      manusc_state: 'publish',
      manusc_date_solution: date,
      events: [
        ...(props.manuscript.events || []),
        {
          version: props.manuscript.manusc_version || 1,
          event: 'Рукопись опубликована',
          user: formatUserName(currentUser.value) || props.currentUserId,
          date,
        },
      ],
    }

    await updateManuscript(props.manuscript.id, updatedManuscript)

    await sendDecisionNotifications(
      `Рукопись будет опубликована в томе ${selectedRelease.value.rel_num}, выпуске ${volume.vol_num}. Следите за выходом этого тома и выпуска, чтобы посмотреть свою рукопись.`,
    )

    emit('updated', updatedManuscript)
    window.alert('Рукопись опубликована.')
    await router.push({ name: 'editor-tasks' })
  } catch (publishError) {
    error.value =
      publishError.response?.data?.message ||
      publishError.message ||
      'Не удалось опубликовать рукопись.'
  } finally {
    isPublishing.value = false
  }
}

async function declineManuscript() {
  if (!window.confirm('Отклонить рукопись?')) return

  error.value = ''

  try {
    const date = new Date().toISOString().slice(0, 10)
    const updatedManuscript = {
      ...props.manuscript,
      manusc_state: 'declined',
      manusc_date_solution: date,
      events: [
        ...(props.manuscript.events || []),
        {
          version: props.manuscript.manusc_version || 1,
          event: 'Рукопись отклонена',
          user: formatUserName(currentUser.value) || props.currentUserId,
          date,
        },
      ],
    }

    await updateManuscript(props.manuscript.id, updatedManuscript)

    await sendDecisionNotifications(
      `Рукопись ${props.manuscript.manusc_title} была отклонена. Для более подробной обратной связи свяжитесь с главным редактором или посмотрите поле «Заметка / комментарий».`,
    )

    emit('updated', updatedManuscript)
    window.alert('Рукопись отклонена.')
    await router.push({ name: 'editor-tasks' })
  } catch (declineError) {
    error.value =
      declineError.response?.data?.message ||
      declineError.message ||
      'Не удалось отклонить рукопись.'
  }
}

onMounted(loadRelatedData)
</script>

<template>
  <div class="content-block-vertical">
    <span class="text-h2">{{ manuscript.manusc_title }}</span>

    <span class="basic-text">
      <strong>Раздел: </strong>
      {{ sectionNames[manuscript.manusc_section] || manuscript.manusc_section || 'Не указан' }}
    </span>
    <span class="basic-text">
      <strong>Версия: </strong>{{ manuscript.manusc_version ?? 'Не указана' }}
      <span> | </span>
      <strong>Рукопись отправлена: </strong>{{ manuscript.manusc_date_sent || 'Не указана' }}
    </span>

    <span v-if="manuscript.manusc_state !== 'in_work'" class="basic-text">
      <strong>Дата публикации / отклонения: </strong>
      {{ manuscript.manusc_date_solution || 'Не указана' }}
    </span>

    <span v-if="manuscript.manusc_state === 'publish' && publicationVolume" class="basic-text">
      <strong>Том: </strong>{{ publicationRelease?.rel_num ?? '—' }}
      <span> | </span>
      <strong>Выпуск: </strong>{{ publicationVolume.vol_num ?? '—' }}
    </span>

    <section class="content-block-vertical">
      <span class="text-h2">Аннотация</span>
      <span class="basic-text">{{ manuscript.manusc_annotation || 'Нет аннотации' }}</span>
      <span class="text-h2">Ключевые слова</span>
      <span class="basic-text">
        {{ (manuscript.manusc_key_words || []).join('; ') || 'Нет ключевых слов' }}
      </span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Автор(ы)</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="author in authors" :key="author.id">
          {{ formatUserName(author) }} <span v-if="author.user_mail">({{ author.user_mail }})</span>
        </li>
      </ul>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Файлы рукописи</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="file in manuscript.manusc_files || []" :key="file">
          <a :href="downloadUrl(file)" :download="fileName(file)" class="hyperlinks">
            {{ fileName(file) }}
          </a>
        </li>
      </ul>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Сопроводительные письма</span>
      <ul v-if="manuscript.manusc_cover_letters?.length" class="basic-text" style="margin: 0px">
        <li v-for="file in manuscript.manusc_cover_letters" :key="file">
          <a :href="downloadUrl(file)" :download="fileName(file)" class="hyperlinks">
            {{ fileName(file) }}
          </a>
        </li>
      </ul>
      <p v-else class="basic-text">Нет сопроводительного письма.</p>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Обложка рукописи</span>

      <a
        v-if="manuscript.manusc_cover"
        :href="downloadUrl(manuscript.manusc_cover)"
        :download="fileName(manuscript.manusc_cover)"
        class="hyperlinks"
      >
        {{ fileName(manuscript.manusc_cover) }}
      </a>

      <span v-else class="basic-text">Обложка не загружена.</span>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Редактор(ы)</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="editor in editors" :key="editor.id">
          {{ formatUserName(editor) }} <span v-if="editor.user_mail">({{ editor.user_mail }})</span>
        </li>
      </ul>
    </section>

    <section class="content-block-vertical">
      <span class="text-h2">Литература и ссылки</span>
      <ul class="basic-text" style="margin: 0px">
        <li v-for="(item, index) in manuscript.manusc_literature || []" :key="index">{{ item }}</li>
      </ul>
      <span class="text-h2">Благодарности и поддержка</span>
      <span class="basic-text">{{
        (manuscript.manusc_gratitude || []).join('; ') || 'Нет данных'
      }}</span>
      <span class="text-h2">Заметка / комментарий</span>
      <span class="basic-text">{{ manuscript.manusc_note || 'Нет заметки' }}</span>
    </section>

    <span v-if="error" class="basic-text" role="alert">{{ error }}</span>

    <div v-if="manuscript.manusc_state === 'in_work'" class="content-block-horizontal">
      <button type="button" class="general-button" @click="emit('edit')">
        <span class="basic-text-bold">Изменить рукопись</span>
      </button>

      <template v-if="isMainEditor">
        <button type="button" class="general-button" @click="declineManuscript">
          <span class="basic-text-bold">Отклонить рукопись</span>
        </button>
        <button type="button" class="bright-button" @click="showPublishForm = true">
          <span class="basic-text-bold">Опубликовать рукопись</span>
        </button>
      </template>
    </div>

    <div v-if="showPublishForm" class="overlay-form" role="dialog" aria-modal="true">
      <div class="space-between-form">
        <span class="text-h2">Опубликовать рукопись</span>
        <button type="button" class="text-button" @click="showPublishForm = false">
          <span class="basic-text-bold">Закрыть</span>
        </button>
      </div>

      <label class="content-block-vertical">
        <span class="basic-text-bold">Выпуск</span>
        <select v-model="selectedReleaseId" class="enter-box" @change="selectedVolumeId = ''">
          <option value="">Выберите выпуск</option>
          <option
            v-for="release in availableReleases"
            :key="release.id"
            :value="String(release.id)"
          >
            № {{ release.rel_num }}
          </option>
        </select>
      </label>

      <label class="content-block-vertical">
        <span class="basic-text-bold">Том</span>
        <select v-model="selectedVolumeId" class="enter-box" :disabled="!selectedRelease">
          <option value="">Выберите том</option>
          <option v-for="volume in availableVolumes" :key="volume.id" :value="String(volume.id)">
            № {{ volume.vol_num }}
          </option>
        </select>
      </label>

      <span v-if="!availableReleases.length" class="basic-text">
        Нет доступных выпусков со статусом «в работе».
      </span>
      <span v-if="error" class="basic-text" role="alert">{{ error }}</span>

      <button
        type="button"
        class="bright-button"
        :disabled="isPublishing || !selectedVolumeId"
        @click="publishManuscript"
      >
        <span class="basic-text-bold">{{ isPublishing ? 'Публикация...' : 'Опубликовать' }}</span>
      </button>
    </div>

    <span v-if="files.length === 0" class="basic-text" />
  </div>
</template>
