<script setup>
import { computed, onMounted, ref } from 'vue'

import {
  createReview,
  getUsers,
  updateManuscript,
  updateUser,
  uploadReviewFile,
} from '@/api/gournalApi'
import { formatUserName } from '@/utils/manuscriptPresentation'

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

const emit = defineEmits(['sent'])
const fileInput = ref(null)
const selectedFiles = ref([])
const comment = ref('')
const users = ref([])
const error = ref('')
const isSaving = ref(false)

const canSubmit = computed(() => selectedFiles.value.length > 0 || comment.value.trim().length > 0)

function today() {
  return new Date().toISOString().slice(0, 10)
}

function randomId() {
  const digits = Math.floor(100000 + Math.random() * 900000)
  const symbols = Math.random().toString(36).slice(2, 8)
  return `rev-${new Date().getFullYear()}-${digits}-${symbols}`
}

async function loadUser() {
  try {
    const { data } = await getUsers()
    users.value = data
  } catch (loadError) {
    error.value = loadError.message || 'Не удалось загрузить пользователя.'
  }
}

function selectFiles(event) {
  selectedFiles.value = [...selectedFiles.value, ...Array.from(event.target.files || [])]
  event.target.value = ''
}

function removeFile(index) {
  selectedFiles.value.splice(index, 1)
}

async function sendReview() {
  if (!canSubmit.value) {
    error.value = 'Заполните хотя бы одно из двух полей'
    return
  }

  isSaving.value = true
  error.value = ''

  try {
    const date = today()
    const reviewer = users.value.find((user) => String(user.id) === String(props.currentUserId))
    const reviewerName = formatUserName(reviewer) || props.currentUserId
    const revFiles = []

    for (const file of selectedFiles.value) {
      const { filename } = await uploadReviewFile(file)
      revFiles.push(`../public/reviews/${filename}`)
    }

    if (comment.value.trim()) {
      const commentFile = new File([comment.value.trim()], `review-authors-${Date.now()}.txt`, {
        type: 'text/plain',
      })
      const { filename } = await uploadReviewFile(commentFile)
      revFiles.push(`../public/reviews/${filename}`)
    }

    const review = {
      id: randomId(),
      manusc_id: props.manuscript.id,
      reviewer_id: props.currentUserId,
      rev_state: 'in_work',
      rev_date: date,
      rev_purpose: 'for_authors',
      rev_files: revFiles,
    }

    await createReview(review)

    const updatedManuscript = {
      ...props.manuscript,
      reviews: [...new Set([...(props.manuscript.reviews || []), review.id])],
      events: [
        ...(props.manuscript.events || []),
        {
          version: props.manuscript.manusc_version || 1,
          event: 'Добавлен комментарий для авторов',
          user: reviewerName,
          date,
        },
      ],
    }

    await updateManuscript(props.manuscript.id, updatedManuscript)

    for (const authorId of props.manuscript.manusc_authors_id || []) {
      const author = users.value.find((user) => String(user.id) === String(authorId))

      if (!author) continue

      await updateUser(author.id, {
        notifs: [
          ...(author.notifs || []),
          {
            notific_header: `К Вашей рукописи ${props.manuscript.manusc_title} добавлена рецензия`,
            notific_mean: `Рецензент ${reviewerName} добавил комментарий для авторов к Вашей статье ${props.manuscript.manusc_title}. Ознакомьтесь с рецензией и оспорьте/примите её в разделе «Рецензии» рукописи в разделе «Мои рукописи» на странице профиля`,
            date,
          },
        ],
      })
    }

    selectedFiles.value = []
    comment.value = ''
    emit('sent', updatedManuscript)
    window.alert('Рецензия успешно отправлена')
  } catch (saveError) {
    error.value =
      saveError.response?.data?.message || saveError.message || 'Не удалось отправить рецензию.'
  } finally {
    isSaving.value = false
  }
}

onMounted(loadUser)
</script>

<template>
  <section class="content-block-vertical">
    <h2 class="text-h2">Комментарий для авторов</h2>

    <h2 class="text-h2">Рекомендации для написания рецензии</h2>
    <ul class="basic-text">
      <li>
        Ваш отзыв должен быть конструктивным и направленным на обеспечение точности изложения
        результатов.
      </li>
      <li>Объясните, как можно доработать текст и какие изменения необходимы.</li>
      <li>
        Если вы рекомендуете отклонить статью, укажите причины несоответствия редакционным
        критериям.
      </li>
      <li>Вы можете загрузить файл с комментариями или добавить текст ниже.</li>
    </ul>

    <h2 class="text-h2">Добавьте файлы</h2>

    <input
      ref="fileInput"
      type="file"
      accept=".docx,.dox,.pdf,.txt"
      multiple
      hidden
      @change="selectFiles"
    />

    <div v-if="selectedFiles.length" class="content-block-vertical">
      <div
        v-for="(file, index) in selectedFiles"
        :key="`${file.name}-${index}`"
        class="content-block-horizontal"
      >
        <span class="basic-text">{{ file.name }}</span>
        <button type="button" class="text-button" @click="removeFile(index)">Удалить</button>
      </div>
    </div>

    <p v-else class="basic-text">Добавьте файлы Вашей рецензии (форматов docx, dox, pdf или txt)</p>

    <button type="button" class="general-button" @click="fileInput?.click()">
      <span class="basic-text-bold">Добавить файлы</span>
    </button>

    <p class="basic-text">или напишите комментарий в поле ниже</p>

    <textarea v-model="comment" class="enter-box" rows="10" aria-label="Комментарий для авторов" />

    <p v-if="!canSubmit" class="basic-text">Заполните хотя бы одно из двух полей</p>

    <button type="button" class="bright-button" :disabled="isSaving" @click="sendReview">
      <span class="basic-text-bold">
        {{ isSaving ? 'Отправка...' : 'Отправить рецензию' }}
      </span>
    </button>

    <p v-if="error" class="basic-text" role="alert">{{ error }}</p>
  </section>
</template>
