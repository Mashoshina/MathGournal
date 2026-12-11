<script setup>
import { useRouter } from 'vue-router'

import SiteFooter from '@/components/common/SiteFooter.vue'
import SiteHat from '@/components/common/SiteHat.vue'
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
  <div class="common-page theme-reviewer">
    <SiteHat
      :is-authenticated="authState.isAuthenticated"
      @authorization="openAuthorization"
      @profile="openProfile"
    />

    <router-view style="margin-top: -48px" />

    <SiteFooter />
  </div>
</template>
