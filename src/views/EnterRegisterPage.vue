<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import SiteFooter from '@/components/common/SiteFooter.vue'
import SiteHat from '@/components/common/SiteHat.vue'
import EnterRegisterForm from '@/components/enter/EnterRegisterForm.vue'

const route = useRoute()
const router = useRouter()

const formMode = computed(() => route.meta.formMode || 'enter')

const routeNames = {
  enter: 'auth-enter',
  registration: 'auth-registration',
  'password-recovery': 'auth-password-recovery',
}

function navigateToForm(mode) {
  const name = routeNames[mode]

  if (name) {
    router.push({ name })
  }
}

function goBack() {
  // Кнопка «Назад» на форме входа всегда возвращает на домашнюю страницу.
  if (formMode.value === 'enter') {
    router.replace({ name: 'home' })
    return
  }

  // Между формами регистрации и восстановления пароля сохраняем возврат.
  const previousPath = router.options.history.state.back
  const authPaths = ['/enter', '/registration', '/password-recovery']

  if (authPaths.includes(previousPath)) {
    router.back()
  } else {
    router.replace({ name: 'auth-enter' })
  }
}

function openAuthorization() {
  router.push('/enter')
}

function handleLoginSuccess(user) {
  localStorage.setItem(
    'authenticatedUser',
    JSON.stringify({
      id: user.id,
      username: user.username,
      roles: user.roles ?? [],
    }),
  )
  router.replace({ name: 'home' })
}
</script>

<template>
  <div class="common-page theme-main">
    <SiteHat :is-authenticated="false" @authorization="openAuthorization" />

    <main class="enter-page-content">
      <EnterRegisterForm
        :mode="formMode"
        @navigate="navigateToForm"
        @back="goBack"
        @login-success="handleLoginSuccess"
      />
    </main>

    <SiteFooter />
  </div>
</template>

<style scoped>
.enter-page-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  box-sizing: border-box;
  padding: 48px 0;
  margin-bottom: 48px;
}

@media (max-width: 768px) {
  .enter-page-content {
    padding: 16px 0;
    margin-bottom: 24px;
  }
}
</style>
