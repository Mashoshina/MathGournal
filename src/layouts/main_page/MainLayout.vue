<script setup>
import { useRouter } from 'vue-router'

import SiteFooter from '@/components/common/SiteFooter.vue'
import SiteHat from '@/components/common/SiteHat.vue'

const router = useRouter()

function openAuthorization() {
  router.push({ name: 'auth-enter' })
}
</script>

<template>
  <div class="main-page-body theme-main">
    <SiteHat :is-authenticated="false" @authtorization="openAuthorization" />

    <router-view />

    <SiteFooter />
  </div>
</template>
