import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_BASE_URL, apiRequest, ensureCsrfCookie, extractDownloadFileName } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'
})

describe('apiRequest', () => {
  it('sends credentials and the xsrf header for unsafe requests', async () => {
    document.cookie = 'XSRF-TOKEN=csrf-token'

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue('{"success":true}'),
    })

    vi.stubGlobal('fetch', fetchMock)

    await apiRequest('/api/login', {
      method: 'POST',
      body: { email: 'admin@example.com' },
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe(`${API_BASE_URL}/api/login`)
    expect(options.credentials).toBe('include')
    expect(options.headers.get('X-XSRF-TOKEN')).toBe('csrf-token')
  })

  it('requests the Sanctum csrf cookie endpoint', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      headers: new Headers(),
      text: vi.fn().mockResolvedValue(''),
    })

    vi.stubGlobal('fetch', fetchMock)

    await ensureCsrfCookie()

    expect(fetchMock).toHaveBeenCalledWith(`${API_BASE_URL}/sanctum/csrf-cookie`, expect.objectContaining({
      credentials: 'include',
      method: 'GET',
    }))
  })
})

describe('extractDownloadFileName', () => {
  it('returns the csv default when no header exists', () => {
    expect(extractDownloadFileName('')).toBe('employees.csv')
  })

  it('reads a filename from content-disposition', () => {
    expect(extractDownloadFileName('attachment; filename="team.csv"')).toBe('team.csv')
  })
})
