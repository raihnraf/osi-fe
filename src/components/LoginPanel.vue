<script setup>
import { ref } from 'vue'
import oujiLogoUrl from '../../OujiLogo.jpg'

const props = defineProps({
  isLoading: {
    type: Boolean,
    default: false,
  },
  errorMessage: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['submit'])

const email = ref('admin@example.com')
const password = ref('password')

function submitForm() {
  emit('submit', {
    email: email.value.trim(),
    password: password.value,
  })
}
</script>

<template>
  <section class="auth-shell auth-shell--brand" aria-labelledby="login-title">
    <article class="panel auth-hero" aria-label="Company profile overview">
      <div class="auth-brand">
        <img class="auth-brand__logo" :src="oujiLogoUrl" alt="Ouji Seiyaku logo" />

        <div>
          <p class="eyebrow">PT Ouji Seiyaku Indonesia</p>
          <p class="auth-brand__tagline">Better Everyday, Healthier Everyday.</p>
        </div>
      </div>

      <div class="auth-copy auth-copy--brand">
        <p class="auth-kicker">Internal Employee Operations Portal</p>
        <h1>Employee operations portal for an FMCG team that moves fast and stays organized.</h1>
        <p class="auth-copy__body">
          Built to support Ouji Seiyaku's day-to-day operations across laundry care,
          household cleaning, and hygiene products, with one workspace for teams that need
          clear employee records and dependable internal coordination.
        </p>
      </div>

      <div class="auth-stats" aria-label="Company stats">
        <div class="auth-stat">
          <strong>1,000+</strong>
          <span>SKU household & personal care</span>
        </div>
        <div class="auth-stat">
          <strong>12</strong>
          <span>FMCG product categories</span>
        </div>
        <div class="auth-stat">
          <strong>Global</strong>
          <span>network across Asia-Pacific and beyond</span>
        </div>
      </div>

      <div class="auth-grid">
        <section class="auth-detail-card">
          <p class="auth-detail-card__label">Core Brands</p>
          <div class="auth-chip-group">
            <span class="auth-chip">Dynamo</span>
            <span class="auth-chip">Fab</span>
            <span class="auth-chip">Walch</span>
            <span class="auth-chip">arFUM / KA</span>
            <span class="auth-chip">Wet Wipes</span>
            <span class="auth-chip">Hand Wash</span>
          </div>
        </section>

        <section class="auth-detail-card">
          <p class="auth-detail-card__label">Indonesia Office</p>
          <p class="auth-detail-card__copy">
            Green Office Park 1, BSD City, South Tangerang. Focused on manufacturing and
            distribution for everyday household needs.
          </p>
        </section>

        <section class="auth-detail-card auth-detail-card--wide">
          <p class="auth-detail-card__label">Portal Scope</p>
          <ul class="feature-list feature-list--auth">
            <li>Secure sign-in for internal operational access</li>
            <li>Employee search, status tracking, and detailed records</li>
            <li>Create, edit, delete, and CSV export workflows</li>
          </ul>
        </section>
      </div>
    </article>

    <form class="auth-card auth-card--brand" @submit.prevent="submitForm">
      <div>
        <p class="eyebrow">Sign In</p>
        <h2 id="login-title">Sign in to the operations portal</h2>
        <p class="helper-text helper-text--compact">
          Use the seeded admin account to access the employee management workspace.
        </p>
      </div>

      <label class="field">
        <span>Work email</span>
        <input v-model="email" type="email" autocomplete="username" required />
      </label>

      <label class="field">
        <span>Password</span>
        <input v-model="password" type="password" autocomplete="current-password" required />
      </label>

      <p v-if="props.errorMessage" class="banner banner--error" role="alert">{{ props.errorMessage }}</p>

      <button class="button button--primary" type="submit" :disabled="props.isLoading">
        {{ props.isLoading ? 'Signing in...' : 'Sign in' }}
      </button>

      <div class="auth-note">
        <p class="auth-note__label">Demo access</p>
        <p class="helper-text helper-text--compact">
          `admin@example.com` / `password`
        </p>
      </div>
    </form>
  </section>
</template>
