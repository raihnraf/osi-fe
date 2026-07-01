<script setup>
import { ref } from 'vue'
import { RouterLink, RouterView, useRouter } from 'vue-router'
import { logout, useAuth } from '../lib/auth'
import { clearFlash, useFlash } from '../lib/flash'

const router = useRouter()
const { state } = useAuth()
const flash = useFlash()
const isLoggingOut = ref(false)

async function handleLogout() {
  isLoggingOut.value = true

  try {
    await logout()
    router.push({ name: 'login' })
  } finally {
    isLoggingOut.value = false
  }
}
</script>

<template>
  <div class="dashboard-shell">
    <a class="skip-link" href="#main-content">Skip to main content</a>

    <header class="app-header">
      <div>
        <p class="eyebrow">Authenticated Session</p>
        <RouterLink :to="{ name: 'employees' }" class="logo-link">
          <h1>Employee Management</h1>
        </RouterLink>
        <p class="page-header__copy">
          Signed in as <strong>{{ state.user?.name || state.user?.email }}</strong>
        </p>
      </div>

      <div class="header-actions">
        <nav class="nav-links" aria-label="Primary">
          <RouterLink :to="{ name: 'employees' }" class="nav-link">Employees</RouterLink>
          <RouterLink :to="{ name: 'departments' }" class="nav-link">Departments</RouterLink>
        </nav>

        <button class="button button--ghost" type="button" :disabled="isLoggingOut" @click="handleLogout">
          {{ isLoggingOut ? 'Logging out...' : 'Logout' }}
        </button>
      </div>
    </header>

    <p
      v-if="flash.message"
      :class="['banner', flash.type === 'success' ? 'banner--success' : 'banner--error', 'global-banner']"
      :role="flash.type === 'error' ? 'alert' : 'status'"
      :aria-live="flash.type === 'error' ? 'assertive' : 'polite'"
    >
      <span>{{ flash.message }}</span>
      <button class="text-button" type="button" @click="clearFlash">Dismiss</button>
    </p>

    <main id="main-content" class="layout-content" tabindex="-1">
      <RouterView />
    </main>
  </div>
</template>
