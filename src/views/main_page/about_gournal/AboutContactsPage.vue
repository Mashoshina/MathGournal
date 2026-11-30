<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { getUsers } from '@/api/gournalApi'

const router = useRouter()
const editors = ref([])
const isLoading = ref(true)
const loadError = ref('')

function goBack() {
  if (router.options.history.state.back) router.back()
  else router.push('/about-us')
}

function fullName(user) {
  return [user.first_name, user.last_name, user.patronymic].filter(Boolean).join(' ')
}

function roleName(user) {
  return user.roles?.includes('main_editor') ? 'Главный редактор' : 'Редактор'
}

onMounted(async () => {
  try {
    const { data: users } = await getUsers()

    editors.value = users
      .filter((user) => user.roles?.includes('editor') || user.roles?.includes('main_editor'))
      .sort(
        (a, b) => Number(b.roles.includes('main_editor')) - Number(a.roles.includes('main_editor')),
      )
  } catch (error) {
    loadError.value = error.message || 'Не удалось загрузить состав редакции.'
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <main class="main-page-content-container">
    <button type="button" class="text-button" @click="goBack">
      <span class="basic-text-bold">← Назад</span>
    </button>

    <span class="text-h2">Люди</span>

    <section id="contacts" class="content-block-vertical">
      <span class="text-h2">Контакты</span>

      <div class="content-block-vertical">
        <div class="content-block-vertical">
          <span class="basic-text-bold">Почтовый адрес:</span>
          <span class="basic-text">454001 Chelyabinsk, Kashirin Brothers St., 129, room 447</span>
        </div>

        <div class="content-block-vertical">
          <span class="basic-text-bold">Представитель редакции:</span>
          <span class="basic-text">
            Vladimir E. Fedorov<br />
            Челябинский государственный университет<br />
            454001 Челябинск, ул. Братьев Кашириных, 129, каб. 447<br />
            Телефон: +7(351)7997235<br />
            Факс: +7(351)7420925<br />
            E-mail: <a class="hyperlinks" href="mailto:cpmj@csu.ru">cpmj@csu.ru</a>
          </span>
        </div>

        <div class="content-block-vertical">
          <span class="basic-text-bold">Представитель технической поддержки:</span>
          <span class="basic-text">
            Vladimir E. Fedorov<br />
            Телефон: +7(351)7997235<br />
            E-mail: <a class="hyperlinks" href="mailto:cpmj@csu.ru">cpmj@csu.ru</a>
          </span>
        </div>
      </div>
    </section>

    <section id="editorial-board" class="content-block-vertical">
      <span class="text-h2">Редакция</span>
      <span v-if="isLoading" class="basic-text">Загрузка состава редакции...</span>
      <span v-else-if="loadError" class="basic-text" role="alert">{{ loadError }}</span>

      <ul v-else-if="editors.length" class="basic-text editorial-list">
        <li v-for="editor in editors" :key="editor.id">
          <strong>{{ fullName(editor) }}</strong
          >, {{ roleName(editor) }}
          <span v-if="editor.user_mail">, {{ editor.user_mail }}</span>
          <span v-if="editor.country">, {{ editor.country }}</span>
          <span v-if="editor.organization">, {{ editor.organization }}</span>
        </li>
      </ul>

      <span v-else class="basic-text">Состав редакции не указан.</span>
    </section>
  </main>
</template>

<style scoped>
.editorial-list {
  padding-left: 24px;
}
</style>
