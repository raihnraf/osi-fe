import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let apiRequest
let clearKnownDepartments
let clearStoredToken
let getStoredToken
let storeToken

beforeEach(() => {
  vi.resetModules()

  apiRequest = vi.fn()
  clearKnownDepartments = vi.fn()
  clearStoredToken = vi.fn()
  getStoredToken = vi.fn(() => '')
  storeToken = vi.fn()

  vi.doMock('./api', () => ({
    apiRequest,
    onUnauthorized: vi.fn(),
  }))
  vi.doMock('./employees', () => ({ clearKnownDepartments }))
  vi.doMock('./auth-storage', () => ({
    clearStoredToken,
    getStoredToken,
    storeToken,
  }))
})

afterEach(() => {
  vi.doUnmock('./api')
  vi.doUnmock('./employees')
  vi.doUnmock('./auth-storage')
})

describe('auth session reset', () => {
  it('clears the department cache when the session expires', async () => {
    const auth = await import('./auth')
    const { state } = auth.useAuth()

    state.token = 'token'
    state.user = { id: 'user-1' }

    auth.expireSession('Session expired.')

    expect(clearStoredToken).toHaveBeenCalledTimes(1)
    expect(clearKnownDepartments).toHaveBeenCalledTimes(1)
    expect(state.token).toBe('')
    expect(state.user).toBeNull()
    expect(state.authError).toBe('Session expired.')
  })

  it('logs out locally even when the logout request fails', async () => {
    apiRequest.mockRejectedValue(new Error('API unavailable'))

    const auth = await import('./auth')
    const { state } = auth.useAuth()

    state.token = 'token'
    state.user = { id: 'user-1' }

    await auth.logout()

    expect(apiRequest).toHaveBeenCalledWith('/api/logout', {
      method: 'POST',
      token: 'token',
    })
    expect(clearStoredToken).toHaveBeenCalledTimes(1)
    expect(clearKnownDepartments).toHaveBeenCalledTimes(1)
    expect(state.token).toBe('')
    expect(state.user).toBeNull()
  })
})
