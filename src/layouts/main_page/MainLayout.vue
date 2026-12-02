<script setup>
import { useRouter } from 'vue-router'

import SiteFooter from '@/components/common/SiteFooter.vue'
import SiteHat from '@/components/common/SiteHat.vue'
import MainNavigationBar from '@/components/modules/main_page/MainNavigationBar.vue'
import { authState } from '@/stores/auth'

const router = useRouter()

function openAuthorization() {
  router.push({ name: 'auth-enter' })
}

function openProfile() {
  router.push({ name: 'user-profile' })
}
</script>

<template>
  <div class="main-page-body theme-main">
    <SiteHat
      :is-authenticated="authState.isAuthenticated"
      @authorization="openAuthorization"
      @profile="openProfile"
    />
    <MainNavigationBar :is-authenticated="authState.isAuthenticated" :roles="authState.roles" />
    <router-view />

    <SiteFooter />
  </div>
</template>
