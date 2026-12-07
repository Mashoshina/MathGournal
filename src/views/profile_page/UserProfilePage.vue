<script setup>
/* Страница профиля пользователя */
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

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

const route = useRoute()
const router = useRouter()

const users = ref([])
const manuscripts = ref([])
const loadError = ref('')
const isLoading = ref(true)

const currentUserId = computed(() => authState.user?.id || '')
const currentUser = computed(() =>
  users.value.find((user) => String(user.id) === String(currentUserId.value)),
)

const activeTab = computed(() => {
  if (route.name === 'user-profile-saved') return 'saved'
  if (
    route.name === 'user-profile-manuscripts' ||
    route.name === 'user-profile-manuscript' ||
    route.name === 'user-profile-manuscript-change'
  ) {
    return 'mine'
  }

  return 'account'
})

const isEditingUser = computed(() => route.name === 'user-profile-change')

const savedManuscripts = computed(() => {
  const savedIds = new Set((currentUser.value?.saved_manuscs || []).map(String))
  return manuscripts.value.filter((manuscript) => savedIds.has(String(manuscript.id)))
})

const ownManuscripts = computed(() =>
  manuscripts.value.filter((manuscript) =>
    manuscript.manusc_authors_id?.some((id) => String(id) === String(currentUserId.value)),
  ),
)

const manuscriptStateFilter = ref('all')
const manuscriptDateOrder = ref('newest')

const filteredOwnManuscripts = computed(() => {
  const filtered = ownManuscripts.value.filter(
    (manuscript) =>
      manuscriptStateFilter.value === 'all' ||
      manuscript.manusc_state === manuscriptStateFilter.value,
  )

  return [...filtered].sort((first, second) => {
    const firstDate = String(first.manusc_date_sent || '')
    const secondDate = String(second.manusc_date_sent || '')
    const comparison = firstDate.localeCompare(secondDate)

    return manuscriptDateOrder.value === 'newest' ? -comparison : comparison
  })
})

const selectedManuscript = computed(() => {
  const title = route.params.manuscriptTitle
  if (typeof title !== 'string') return null

  return ownManuscripts.value.find((manuscript) => manuscript.manusc_title === title) || null
})

async function loadProfile() {
  if (!currentUserId.value) {
    await router.replace({ name: 'auth-enter' })
    return
  }

  isLoading.value = true
  loadError.value = ''

  try {
    const [{ data: allUsers }, { data: allManuscripts }] = await Promise.all([
      getUsers(),
      getManuscripts(),
    ])

    users.value = allUsers
    manuscripts.value = allManuscripts
  } catch (error) {
    loadError.value =
      error.response?.data?.message || error.message || 'Не удалось загрузить профиль.'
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

    for (const review of allReviews) {
      if (String(review.reviewer_id) === String(accountId)) {
        await deleteReview(review.id)
      }
    }

    for (const manuscript of allManuscripts) {
      const changes = {}

      for (const field of [
        'manusc_authors_id',
        'editors',
        'reviewers_invited',
        'reviewers_accept',
        'reviewers_declined',
      ]) {
        if (Array.isArray(manuscript[field])) {
          const updatedIds = manuscript[field].filter((id) => String(id) !== String(accountId))

          if (updatedIds.length !== manuscript[field].length) {
            changes[field] = updatedIds
          }
        }
      }

      if (Object.keys(changes).length) {
        await updateManuscript(manuscript.id, changes)
      }
    }

    for (const user of allUsers) {
      if (String(user.id) === String(accountId)) continue

      const savedIds = user.saved_manuscs || []
      const updatedIds = savedIds.filter((id) => String(id) !== String(accountId))

      if (updatedIds.length !== savedIds.length) {
        await updateUser(user.id, { saved_manuscs: updatedIds })
      }
    }

    await deleteUser(accountId)
    setAuthenticatedUser(null)
    await router.replace({ name: 'home' })
  } catch (error) {
    loadError.value =
      error.response?.data?.message ||
      error.message ||
      'Не удалось удалить аккаунт и связанные данные.'
  }
}

function openProfileEdit() {
  router.push({ name: 'user-profile-change' })
}

function switchTab(tab) {
  const routeNames = {
    account: 'user-profile',
    saved: 'user-profile-saved',
    mine: 'user-profile-manuscripts',
  }

  router.push({ name: routeNames[tab] || 'user-profile' })
}

function openManuscript(manuscript) {
  router.push({
    name: 'user-profile-manuscript',
    params: { manuscriptTitle: manuscript.manusc_title },
  })
}

function updateManuscriptInList(updatedManuscript) {
  const index = manuscripts.value.findIndex(
    (manuscript) => String(manuscript.id) === String(updatedManuscript.id),
  )

  if (index === -1) return

  manuscripts.value[index] = updatedManuscript
}

async function refreshProfile() {
  await loadProfile()
  await router.replace({ name: 'user-profile' })
}

function cancelProfileEdit() {
  router.push({ name: 'user-profile' })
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
          :aria-pressed="activeTab === 'account'"
          @click="switchTab('account')"
        >
          <span class="basic-text-bold">Сведения об аккаунте</span>
        </button>

        <button
          class="navigation-small"
          type="button"
          :aria-pressed="activeTab === 'saved'"
          @click="switchTab('saved')"
        >
          <span class="basic-text-bold">Сохранённые рукописи</span>
        </button>

        <button
          class="navigation-small"
          type="button"
          :aria-pressed="activeTab === 'mine'"
          @click="switchTab('mine')"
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
          @cancel="cancelProfileEdit"
        />
        <UserInfoModule v-else :user-id="currentUserId" @edit="openProfileEdit" />

        <button type="button" class="general-button" @click="router.push('/password-recovery')">
          <span class="basic-text-bold">Изменить пароль</span>
        </button>
      </section>

      <section v-else-if="activeTab === 'saved'" class="content-block-vertical">
        <h2 class="text-h2">Сохранённые рукописи</h2>

        <MainManuscriptPreview
          v-for="manuscript in savedManuscripts"
          :key="manuscript.id"
          :manuscript-id="String(manuscript.id)"
          :is-authenticated="true"
          :current-user-id="String(currentUserId)"
        />
        <p v-if="savedManuscripts.length === 0" class="basic-text">Нет сохранённых рукописей.</p>
      </section>

      <section v-else class="content-block-vertical">
        <h2 class="text-h2">Мои рукописи</h2>

        <div class="content-block-horizontal manuscript-filters">
          <label class="content-block-vertical manuscript-filter">
            <span class="basic-text-bold">Состояние рукописи</span>
            <select v-model="manuscriptStateFilter" class="enter-box">
              <option value="all">Все</option>
              <option value="publish">Опубликованные</option>
              <option value="declined">Отклонённые</option>
              <option value="in_work">В работе</option>
            </select>
          </label>

          <label class="content-block-vertical manuscript-filter">
            <span class="basic-text-bold">Сортировка по дате подачи</span>
            <select v-model="manuscriptDateOrder" class="enter-box">
              <option value="newest">Сначала новые</option>
              <option value="oldest">Сначала старые</option>
            </select>
          </label>
        </div>

        <button
          v-for="manuscript in filteredOwnManuscripts"
          :key="manuscript.id"
          type="button"
          class="text-button hyperlinks manuscript-link"
          @click="openManuscript(manuscript)"
        >
          {{ manuscript.manusc_title }}
        </button>

        <p v-if="ownManuscripts.length === 0" class="basic-text">
          Вы пока не отправляли рукописей.
        </p>
        <p v-else-if="filteredOwnManuscripts.length === 0" class="basic-text">
          Нет рукописей с выбранным состоянием.
        </p>

        <template v-if="selectedManuscript">
          <UsersManuscriptsContent
            :key="selectedManuscript.id"
            :manuscript="selectedManuscript"
            :current-user-id="String(currentUserId)"
            @updated="updateManuscriptInList"
          />
        </template>

        <p
          v-else-if="
            route.name === 'user-profile-manuscript' ||
            route.name === 'user-profile-manuscript-change'
          "
          class="basic-text"
          role="alert"
        >
          Рукопись не найдена в ваших рукописях.
        </p>
      </section>
    </template>
  </main>
</template>

<style scoped>
.manuscript-filters {
  align-items: flex-end;
}

.manuscript-filter {
  flex: 1 1 220px;
  min-width: 180px;
}

.manuscript-link {
  align-self: flex-start;
  width: fit-content;
}
</style>
