import { computed, reactive } from 'vue'
import { apiRequest, onUnauthorized } from './api'
import { clearStoredToken, getStoredToken, storeToken } from './auth-storage'
import { clearKnownDepartments } from './employees'

const state = reactive({
  token: getStoredToken(),
  user: null,
  isReady: false,
  isLoggingIn: false,
  authError: '',
})

let bootstrapPromise = null

export function useAuth() {
  return {
    state,
    isAuthenticated: computed(() => Boolean(state.token && state.user)),
  }
}

export async function initializeAuth() {
  if (state.isReady) {
    return Boolean(state.token && state.user)
  }

  if (bootstrapPromise) {
    return bootstrapPromise
  }

  bootstrapPromise = (async () => {
    if (!state.token) {
      state.isReady = true
      return false
    }

    try {
      const response = await apiRequest('/api/me', { token: state.token })
      state.user = extractUser(response)
      return true
    } catch {
      resetSession()
      return false
    } finally {
      state.isReady = true
      bootstrapPromise = null
    }
  })()

  return bootstrapPromise
}

export async function login(credentials) {
  state.isLoggingIn = true
  state.authError = ''

  try {
    const response = await apiRequest('/api/login', {
      method: 'POST',
      body: credentials,
    })

    const payload = response?.data || response

    if (!payload?.token || !payload?.user) {
      throw new Error('Login response is missing token or user data.')
    }

    state.token = payload.token
    state.user = payload.user
    storeToken(payload.token)
    return payload.user
  } catch (error) {
    state.authError = error?.message || 'Unable to sign in.'
    throw error
  } finally {
    state.isLoggingIn = false
  }
}

export async function logout() {
  const activeToken = state.token
  resetSession()

  if (!activeToken) {
    return
  }

  try {
    await apiRequest('/api/logout', {
      method: 'POST',
      token: activeToken,
    })
  } catch {
    // Local logout is enough even if the API is already unavailable.
  }
}

export function clearAuthError() {
  state.authError = ''
}

export function expireSession(message = 'Your session expired. Please sign in again.') {
  resetSession()
  state.authError = message
}

function extractUser(response) {
  return response?.data || response?.user || response
}

function resetSession() {
  state.token = ''
  state.user = null
  clearStoredToken()
  clearKnownDepartments()
}

onUnauthorized(() => {
  expireSession()
})
