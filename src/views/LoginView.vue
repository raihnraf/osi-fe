<script setup>
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LoginPanel from '../components/LoginPanel.vue'
import { clearAuthError, login, useAuth } from '../lib/auth'

const route = useRoute()
const router = useRouter()
const { state, isAuthenticated } = useAuth()

watch(
  isAuthenticated,
  (authenticated) => {
    if (authenticated) {
      router.replace(String(route.query.redirect || '/employees'))
    }
  },
  { immediate: true },
)

async function handleSubmit(credentials) {
  clearAuthError()

  try {
    await login(credentials)
    router.replace(String(route.query.redirect || '/employees'))
  } catch {
    // Error state is already stored in auth state for rendering.
  }
}
</script>

<template>
  <LoginPanel :is-loading="state.isLoggingIn" :error-message="state.authError" @submit="handleSubmit" />
</template>
