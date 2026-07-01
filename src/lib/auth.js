import { computed, reactive } from 'vue'
import { apiRequest, ensureCsrfCookie, onUnauthorized } from './api'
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
    isAuthenticated: computed(() => Boolean(state.user)),
  }
}

export async function initializeAuth() {
  if (state.isReady) {
    return Boolean(state.user)
  }

  if (bootstrapPromise) {
    return bootstrapPromise
  }

  bootstrapPromise = (async () => {
    try {
      state.user = await fetchCurrentUser({ silent: true })
      return Boolean(state.user)
    } catch (error) {
      if (state.token && error?.status === 401) {
        clearStoredToken()
        state.token = ''

        try {
          state.user = await fetchCurrentUser({ silent: true })
          return Boolean(state.user)
        } catch {
          // Fall through to local reset when neither token nor cookie session is valid.
        }
      }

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
    try {
      await ensureCsrfCookie()
    } catch (error) {
      if (error?.status !== 404) {
        throw error
      }
    }

    const response = await apiRequest('/api/login', {
      method: 'POST',
      body: credentials,
      skipUnauthorizedHandler: true,
    })

    const payload = response?.data || response

    if (payload?.token) {
      state.token = payload.token
      storeToken(payload.token)
    } else {
      state.token = ''
      clearStoredToken()
    }

    const authenticatedUser = extractUser(payload) || await fetchCurrentUser({ silent: true })

    if (!authenticatedUser) {
      throw new Error('Login response is missing authenticated user data.')
    }

    state.user = authenticatedUser
    return authenticatedUser
  } catch (error) {
    state.authError = error?.message || 'Unable to sign in.'
    throw error
  } finally {
    state.isLoggingIn = false
  }
}

export async function logout() {
  const activeToken = state.token
  const hadActiveSession = Boolean(activeToken || state.user)
  resetSession()

  if (!hadActiveSession) {
    return
  }

  try {
    await apiRequest('/api/logout', {
      method: 'POST',
      token: activeToken,
      skipUnauthorizedHandler: true,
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
  if (!response || typeof response !== 'object') {
    return null
  }

  if (response.user && typeof response.user === 'object') {
    return response.user
  }

  if (response.data && typeof response.data === 'object' && !('token' in response.data)) {
    return response.data
  }

  if ('id' in response || 'email' in response || 'name' in response) {
    return response
  }

  return null
}

async function fetchCurrentUser({ silent = false } = {}) {
  const response = await apiRequest('/api/me', {
    token: state.token,
    skipUnauthorizedHandler: silent,
  })

  return extractUser(response)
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
