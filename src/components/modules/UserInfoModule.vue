<script setup>
import { onMounted, ref, watch } from 'vue'
import { getUserById } from '@/api/gournalApi'

const props = defineProps({
  userId: { type: String, required: true },
})

const emit = defineEmits(['edit'])
const user = ref(null)
const loadError = ref('')
const isLoading = ref(true)

const roleNames = {
  author: 'Автор / читатель',
  main_editor: 'Главный редактор',
  editor: 'Редактор',
  reviewer: 'Рецензент',
  admin: 'Администратор',
}

function genderName(gender) {
  if (gender === 'w') return 'Женский'
  if (gender === 'm') return 'Мужской'
  return 'Не указано'
}

async function loadUser() {
  isLoading.value = true
  loadError.value = ''

  try {
    const { data } = await getUserById(props.userId)
    user.value = data
  } catch (error) {
    loadError.value = error.message || 'Не удалось загрузить сведения пользователя.'
  } finally {
    isLoading.value = false
  }
}

onMounted(loadUser)
watch(() => props.userId, loadUser)
</script>

<template>
  <section class="content-block-vertical">
    <span class="text-h2">Профиль пользователя</span>

    <span v-if="isLoading" class="basic-text">Загрузка сведений...</span>
    <span v-else-if="loadError" class="basic-text" role="alert">{{ loadError }}</span>

    <template v-else-if="user">
      <span class="text-h2">Сведения об аккаунте</span>

      <span class="basic-text">
        <strong>Имя пользователя: </strong>{{ user.username || 'Не указано' }}
      </span>
      <span class="basic-text">
        <strong>Электронная почта: </strong>{{ user.user_mail || 'Не указана' }}
      </span>
      <span class="basic-text"><strong>Пол: </strong>{{ genderName(user.gender) }}</span>
      <span class="basic-text"><strong>Имя: </strong>{{ user.first_name || 'Не указано' }}</span>
      <span class="basic-text"><strong>Фамилия: </strong>{{ user.last_name || 'Не указана' }}</span>
      <span class="basic-text"
        ><strong>Отчество: </strong>{{ user.patronymic || 'Не указано' }}</span
      >
      <span class="basic-text">
        <strong>Организация: </strong>{{ user.organization || 'Не указана' }}
      </span>

      <span class="basic-text">
        <strong>URL: </strong>
        <a
          v-if="user.url"
          class="hyperlinks"
          :href="user.url"
          target="_blank"
          rel="noopener noreferrer"
        >
          {{ user.url }}
        </a>
        <span v-else>Не указан</span>
      </span>

      <span class="basic-text"><strong>Телефон: </strong>{{ user.phone || 'Не указан' }}</span>
      <span class="basic-text"><strong>ORCID ID: </strong>{{ user.orcid || 'Не указан' }}</span>
      <span class="basic-text"><strong>Страна: </strong>{{ user.country || 'Не указана' }}</span>
      <span class="basic-text"><strong>Подпись: </strong>{{ user.signature || 'Не указана' }}</span>
      <span class="basic-text">
        <strong>Биографическое описание: </strong>{{ user.biography || 'Не указано' }}
      </span>

      <div>
        <strong class="basic-text-bold">Роли:</strong>
        <ul class="basic-text" style="margin: 0px">
          <li v-for="role in user.roles || []" :key="role">
            {{ roleNames[role] || role }}
          </li>
          <li v-if="!user.roles?.length">Автор / читатель</li>
        </ul>
      </div>

      <button type="button" class="text-button" @click="emit('edit')">
        <span class="basic-text-bold">Изменить сведения об аккаунте</span>
      </button>
    </template>
  </section>
</template>
