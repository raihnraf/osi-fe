<script setup>
import { onMounted, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { initializeAuth, useAuth } from './lib/auth'

const route = useRoute()
const router = useRouter()
const { state, isAuthenticated } = useAuth()

onMounted(async () => {
  await initializeAuth()
  redirectIfNeeded()
})

watch([() => state.isReady, isAuthenticated, () => route.fullPath], () => {
  redirectIfNeeded()
})

function redirectIfNeeded() {
  if (!state.isReady) {
    return
  }

  if (route.meta.requiresAuth && !isAuthenticated.value) {
    router.replace({
      name: 'login',
      query: { redirect: route.fullPath },
    })
  }
}
</script>

<template>
  <main class="app-shell">
    <div v-if="!state.isReady" class="boot-panel">
      <p class="eyebrow">Employee Management System</p>
      <h1>Checking your saved session...</h1>
    </div>

    <RouterView v-else />
  </main>
</template>
