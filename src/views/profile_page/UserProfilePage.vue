<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import { authState, setAuthenticatedUser } from '@/stores/auth'
import {
  deleteReview,
  deleteUser,
  getManuscripts,
  getReviews,
  getUsers,
  updateManuscript,
  updateUser,
} from '@/api/gournalApi'
import UserInfoModule from '@/components/modules/UserInfoModule.vue'
import UserChangeInfoModule from '@/components/modules/profile_page/UserChangeInfoModule.vue'
import MainManuscriptPreview from '@/components/modules/main_page/MainManuscriptPreview.vue'
import UsersManuscriptsContent from '@/components/modules/profile_page/UsersManuscriptsContent.vue'

const router = useRouter()
const activeTab = ref('account')
const isEditingUser = ref(false)
const selectedManuscript = ref(null)
const users = ref([])
const manuscripts = ref([])
const loadError = ref('')
const isLoading = ref(true)

const currentUserId = computed(() => authState.user?.id || '')
const currentUser = computed(() => users.value.find((user) => user.id === currentUserId.value))

const savedManuscripts = computed(() => {
  const ids = currentUser.value?.saved_manuscs || []
  return manuscripts.value.filter((manuscript) => ids.includes(manuscript.id))
})

const ownManuscripts = computed(() =>
  manuscripts.value.filter((manuscript) =>
    manuscript.manusc_authors_id?.includes(currentUserId.value),
  ),
)

async function loadProfile() {
  if (!currentUserId.value) {
    await router.replace({ name: 'auth-enter' })
    return
  }

  isLoading.value = true
  try {
    const [{ data: allUsers }, { data: allManuscripts }] = await Promise.all([
      getUsers(),
      getManuscripts(),
    ])
    users.value = allUsers
    manuscripts.value = allManuscripts
  } catch (error) {
    loadError.value = error.message || 'Не удалось загрузить профиль.'
  } finally {
    isLoading.value = false
  }
}

function logout() {
  setAuthenticatedUser(null)
  router.replace({ name: 'home' })
}

async function removeAccount() {
  if (!window.confirm('Удалить аккаунт? Это действие нельзя отменить.')) return

  try {
    const [{ data: allUsers }, { data: allManuscripts }, { data: allReviews }] = await Promise.all([
      getUsers(),
      getManuscripts(),
      getReviews(),
    ])

    const accountId = currentUserId.value

    // Удаляем или обновляем привязанные рецензии.
    for (const review of allReviews) {
      if (review.reviewer_id === accountId) await deleteReview(review.id)
    }

    // Удаляем ID аккаунта из рукописей и назначений.
    for (const manuscript of allManuscripts) {
      const changes = {}
      for (const field of [
        'manusc_authors_id',
        'editors',
        'reviewers_invited',
        'reviewers_accept',
        'reviewers_declined',
      ]) {
        if (Array.isArray(manuscript[field]) && manuscript[field].includes(accountId)) {
          changes[field] = manuscript[field].filter((id) => id !== accountId)
        }
      }
      if (Object.keys(changes).length) await updateManuscript(manuscript.id, changes)
    }

    // Убираем сохранённые статьи из других профилей.
    for (const user of allUsers) {
      if (user.id !== accountId && user.saved_manuscs?.includes(accountId)) {
        await updateUser(user.id, {
          saved_manuscs: user.saved_manuscs.filter((id) => id !== accountId),
        })
      }
    }

    await deleteUser(accountId)
    setAuthenticatedUser(null)
    await router.replace({ name: 'home' })
  } catch (error) {
    loadError.value = error.message || 'Не удалось удалить аккаунт и связанные данные.'
  }
}

function selectManuscript(manuscript) {
  selectedManuscript.value = manuscript
}

async function refreshProfile() {
  isEditingUser.value = false
  await loadProfile()
}

onMounted(loadProfile)
</script>

<template>
  <main class="main-page-content-container">
    <h1 class="text-h2">Ваш профиль</h1>

    <p v-if="isLoading" class="basic-text">Загрузка профиля...</p>
    <p v-else-if="loadError" class="basic-text" role="alert">{{ loadError }}</p>

    <template v-else-if="currentUser">
      <nav class="content-block-horizontal" aria-label="Разделы профиля">
        <button
          class="navigation-small"
          type="button"
          @click="
            activeTab = 'account'
            selectedManuscript = null
          "
        >
          <span class="basic-text-bold">Сведения об аккаунте</span>
        </button>
        <button
          class="navigation-small"
          type="button"
          @click="
            activeTab = 'saved'
            selectedManuscript = null
          "
        >
          <span class="basic-text-bold">Сохранённые рукописи</span>
        </button>
        <button
          class="navigation-small"
          type="button"
          @click="
            activeTab = 'mine'
            selectedManuscript = null
          "
        >
          <span class="basic-text-bold">Мои рукописи</span>
        </button>
      </nav>

      <section v-if="activeTab === 'account'" class="content-block-vertical">
        <div class="content-block-horizontal">
          <button class="text-button" type="button" @click="logout">
            <span class="basic-text-bold">Выйти из аккаунта</span>
          </button>
          <button class="text-button" type="button" @click="removeAccount">
            <span class="basic-text-bold">Удалить аккаунт</span>
          </button>
        </div>

        <UserChangeInfoModule
          v-if="isEditingUser"
          :user-id="currentUserId"
          @saved="refreshProfile"
          @cancel="isEditingUser = false"
        />
        <UserInfoModule v-else :user-id="currentUserId" @edit="isEditingUser = true" />

        <button type="button" class="general-button" @click="router.push('/password-recovery')">
          <span class="basic-text-bold">Изменить пароль</span>
        </button>
      </section>

      <section v-else-if="activeTab === 'saved'" class="content-block-vertical">
        <h2 class="text-h2">Сохранённые рукописи</h2>

        <MainManuscriptPreview
          v-for="manuscript in savedManuscripts"
          :key="manuscript.id"
          :manuscript-id="manuscript.id"
          :is-authenticated="true"
          :current-user-id="currentUserId"
        />
        <p v-if="savedManuscripts.length === 0" class="basic-text">Нет сохранённых рукописей.</p>
      </section>

      <section v-else class="content-block-vertical">
        <h2 class="text-h2">Мои рукописи</h2>

        <button
          v-for="manuscript in ownManuscripts"
          :key="manuscript.id"
          type="button"
          class="text-button hyperlinks"
          @click="selectManuscript(manuscript)"
        >
          {{ manuscript.manusc_title }}
        </button>

        <p v-if="ownManuscripts.length === 0" class="basic-text">
          Вы пока не отправляли рукописей.
        </p>

        <UsersManuscriptsContent
          v-if="selectedManuscript"
          :manuscript="selectedManuscript"
          :current-user-id="currentUserId"
        />
      </section>
    </template>
  </main>
</template>
