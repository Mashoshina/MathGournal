<script setup>
/* Изменение сведений о пользователе */
import { onMounted, reactive, ref } from 'vue'
import { getUserById, getUsers, updateUser } from '@/api/gournalApi'

const props = defineProps({
  userId: { type: String, required: true },
})

const emit = defineEmits(['saved', 'cancel'])

const form = reactive({
  username: '',
  user_mail: '',
  gender: '',
  first_name: '',
  last_name: '',
  patronymic: '',
  organization: '',
  url: '',
  phone: '',
  orcid: '',
  country: '',
  signature: '',
  biography: '',
})

const error = ref('')
const fieldErrors = reactive({})
const isSaving = ref(false)

async function loadUser() {
  const { data: user } = await getUserById(props.userId)

  for (const key of Object.keys(form)) {
    form[key] = user[key] || ''
  }
}

function validateRequiredFields() {
  Object.keys(fieldErrors).forEach((key) => delete fieldErrors[key])

  for (const key of ['username', 'user_mail', 'first_name', 'last_name']) {
    if (!form[key].trim()) {
      fieldErrors[key] = 'Заполните это поле'
      return false
    }
  }

  if (!/^[a-z0-9_-]{6,}$/.test(form.username)) {
    fieldErrors.username =
      'Имя пользователя: строчные латинские буквы, цифры, дефис или подчёркивание; минимум 6 символов'
    return false
  }

  return true
}

async function save() {
  error.value = ''
  if (!validateRequiredFields()) return

  isSaving.value = true

  try {
    const { data: users } = await getUsers()
    const anotherUser = (user) => user.id !== props.userId

    if (
      users.some(
        (user) => anotherUser(user) && user.username?.toLowerCase() === form.username.toLowerCase(),
      )
    ) {
      fieldErrors.username = 'Это имя пользователя уже занято'
      return
    }

    if (
      users.some(
        (user) =>
          anotherUser(user) && user.user_mail?.toLowerCase() === form.user_mail.toLowerCase(),
      )
    ) {
      fieldErrors.user_mail = 'Эта электронная почта пользователя уже привязана к другому аккаунту'
      return
    }

    if (form.phone && users.some((user) => anotherUser(user) && user.phone === form.phone)) {
      fieldErrors.phone = 'Этот номер привязан к другому аккаунту'
      return
    }

    const { data } = await updateUser(props.userId, form)
    emit('saved', data)
  } catch (saveError) {
    error.value = saveError.message || 'Не удалось сохранить изменения.'
  } finally {
    isSaving.value = false
  }
}

onMounted(async () => {
  try {
    await loadUser()
  } catch (loadError) {
    error.value = loadError.message || 'Не удалось загрузить сведения пользователя.'
  }
})
</script>

<template>
  <form class="content-block-vertical" @submit.prevent="save">
    <span class="text-h2">Изменить сведения об аккаунте</span>

    <label class="basic-text-bold" for="profile-username">Имя пользователя</label>
    <input id="profile-username" v-model="form.username" class="enter-box" />
    <span class="basic-text"
      >Только строчные латинские буквы, цифры, дефис и подчёркивание; минимум 6 символов.</span
    >
    <span v-if="fieldErrors.username" class="field-error" role="alert">{{
      fieldErrors.username
    }}</span>

    <label class="basic-text-bold" for="profile-email">Электронная почта</label>
    <input id="profile-email" v-model="form.user_mail" class="enter-box" type="email" />
    <span v-if="fieldErrors.user_mail" class="field-error" role="alert">{{
      fieldErrors.user_mail
    }}</span>

    <label class="basic-text-bold" for="profile-gender">Пол</label>
    <select id="profile-gender" v-model="form.gender" class="enter-box">
      <option value="">Не указано</option>
      <option value="w">Женский</option>
      <option value="m">Мужской</option>
    </select>

    <label class="basic-text-bold" for="profile-first-name">Имя</label>
    <input id="profile-first-name" v-model="form.first_name" class="enter-box" />
    <span v-if="fieldErrors.first_name" class="field-error" role="alert">{{
      fieldErrors.first_name
    }}</span>

    <label class="basic-text-bold" for="profile-last-name">Фамилия</label>
    <input id="profile-last-name" v-model="form.last_name" class="enter-box" />
    <span v-if="fieldErrors.last_name" class="field-error" role="alert">{{
      fieldErrors.last_name
    }}</span>

    <label class="basic-text-bold" for="profile-patronymic">Отчество</label>
    <input id="profile-patronymic" v-model="form.patronymic" class="enter-box" />

    <label class="basic-text-bold" for="profile-organization">Организация</label>
    <input id="profile-organization" v-model="form.organization" class="enter-box" />

    <label class="basic-text-bold" for="profile-url">URL</label>
    <input id="profile-url" v-model="form.url" class="enter-box" type="url" />

    <label class="basic-text-bold" for="profile-phone">Телефон</label>
    <input id="profile-phone" v-model="form.phone" class="enter-box" />
    <span v-if="fieldErrors.phone" class="field-error" role="alert">{{ fieldErrors.phone }}</span>

    <label class="basic-text-bold" for="profile-orcid">ORCID ID</label>
    <input id="profile-orcid" v-model="form.orcid" class="enter-box" />

    <label class="basic-text-bold" for="profile-country">Страна</label>
    <input id="profile-country" v-model="form.country" class="enter-box" />

    <label class="basic-text-bold" for="profile-signature">Подпись</label>
    <input id="profile-signature" v-model="form.signature" class="enter-box" />

    <label class="basic-text-bold" for="profile-biography">Биографическое описание</label>
    <textarea id="profile-biography" v-model="form.biography" class="enter-box biography-input" />

    <span v-if="error" class="field-error" role="alert">{{ error }}</span>

    <div class="content-block-horizontal">
      <button type="submit" class="bright-button" :disabled="isSaving">
        <span class="basic-text-bold">{{
          isSaving ? 'Сохранение...' : 'Сохранить изменения'
        }}</span>
      </button>
      <button type="button" class="general-button" @click="emit('cancel')">
        <span class="basic-text-bold">Отменить</span>
      </button>
    </div>
  </form>
</template>

<style scoped>
.biography-input {
  min-height: 140px;
  resize: vertical;
}

.field-error {
  color: var(--red-error);
}
</style>
