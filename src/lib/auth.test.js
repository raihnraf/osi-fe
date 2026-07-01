import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let apiRequest
let ensureCsrfCookie
let clearKnownDepartments
let clearStoredToken
let getStoredToken
let storeToken

beforeEach(() => {
  vi.resetModules()

  apiRequest = vi.fn()
  ensureCsrfCookie = vi.fn()
  clearKnownDepartments = vi.fn()
  clearStoredToken = vi.fn()
  getStoredToken = vi.fn(() => '')
  storeToken = vi.fn()

  vi.doMock('./api', () => ({
    apiRequest,
    ensureCsrfCookie,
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
  it('restores a cookie-backed session even without a stored token', async () => {
    apiRequest.mockResolvedValue({ data: { id: 'user-1', email: 'admin@example.com' } })

    const auth = await import('./auth')
    const isAuthenticated = await auth.initializeAuth()
    const { state } = auth.useAuth()

    expect(isAuthenticated).toBe(true)
    expect(apiRequest).toHaveBeenCalledWith('/api/me', {
      token: '',
      skipUnauthorizedHandler: true,
    })
    expect(state.user).toEqual({ id: 'user-1', email: 'admin@example.com' })
  })

  it('stores the bearer token when login returns one', async () => {
    ensureCsrfCookie.mockResolvedValue(null)
    apiRequest.mockResolvedValue({
      data: {
        token: 'token',
        user: { id: 'user-1', email: 'admin@example.com' },
      },
    })

    const auth = await import('./auth')
    const user = await auth.login({ email: 'admin@example.com', password: 'password' })
    const { state } = auth.useAuth()

    expect(ensureCsrfCookie).toHaveBeenCalledTimes(1)
    expect(storeToken).toHaveBeenCalledWith('token')
    expect(state.token).toBe('token')
    expect(user).toEqual({ id: 'user-1', email: 'admin@example.com' })
  })

  it('supports cookie-only login responses by loading the current user after sign-in', async () => {
    ensureCsrfCookie.mockResolvedValue(null)
    apiRequest
      .mockResolvedValueOnce({ message: 'Logged in' })
      .mockResolvedValueOnce({ data: { id: 'user-1', email: 'admin@example.com' } })

    const auth = await import('./auth')
    const user = await auth.login({ email: 'admin@example.com', password: 'password' })
    const { state } = auth.useAuth()

    expect(clearStoredToken).toHaveBeenCalledTimes(1)
    expect(state.token).toBe('')
    expect(user).toEqual({ id: 'user-1', email: 'admin@example.com' })
    expect(apiRequest).toHaveBeenNthCalledWith(1, '/api/login', {
      method: 'POST',
      body: { email: 'admin@example.com', password: 'password' },
      skipUnauthorizedHandler: true,
    })
    expect(apiRequest).toHaveBeenNthCalledWith(2, '/api/me', {
      token: '',
      skipUnauthorizedHandler: true,
    })
  })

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
      skipUnauthorizedHandler: true,
    })
    expect(clearStoredToken).toHaveBeenCalledTimes(1)
    expect(clearKnownDepartments).toHaveBeenCalledTimes(1)
    expect(state.token).toBe('')
    expect(state.user).toBeNull()
  })

  it('posts logout even for cookie-backed sessions without a bearer token', async () => {
    apiRequest.mockResolvedValue(null)

    const auth = await import('./auth')
    const { state } = auth.useAuth()

    state.user = { id: 'user-1' }

    await auth.logout()

    expect(apiRequest).toHaveBeenCalledWith('/api/logout', {
      method: 'POST',
      token: '',
      skipUnauthorizedHandler: true,
    })
  })
})
