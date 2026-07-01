const defaultBaseUrl = 'http://127.0.0.1:8000'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || defaultBaseUrl).replace(/\/$/, '')

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    token = '',
    body,
    headers = {},
    responseType = 'json',
    skipUnauthorizedHandler = false,
  } = options

  const requestHeaders = new Headers(headers)
  const requestMethod = method.toUpperCase()

  if (token) {
    requestHeaders.set('Authorization', `Bearer ${token}`)
  }

  const csrfToken = readCookie('XSRF-TOKEN')

  if (csrfToken && !requestHeaders.has('X-XSRF-TOKEN') && !['GET', 'HEAD', 'OPTIONS'].includes(requestMethod)) {
    requestHeaders.set('X-XSRF-TOKEN', decodeURIComponent(csrfToken))
  }

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set('Content-Type', 'application/json')
    requestHeaders.set('Accept', 'application/json')
  }

  if (!requestHeaders.has('Accept')) {
    requestHeaders.set('Accept', responseType === 'blob' ? 'text/csv,application/json' : 'application/json')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: requestMethod,
    headers: requestHeaders,
    body: body === undefined || body instanceof FormData ? body : JSON.stringify(body),
    credentials: 'include',
  })

  if (!response.ok) {
    if (response.status === 401 && unauthorizedHandler && !skipUnauthorizedHandler) {
      unauthorizedHandler()
    }
    throw await createApiError(response)
  }

  if (responseType === 'blob') {
    return {
      blob: await response.blob(),
      fileName: extractDownloadFileName(response.headers.get('content-disposition')),
    }
  }

  if (response.status === 204) {
    return null
  }

  const rawText = await response.text()
  return rawText ? JSON.parse(rawText) : null
}

let unauthorizedHandler = null

export function onUnauthorized(handler) {
  unauthorizedHandler = handler
}

export async function ensureCsrfCookie() {
  return apiRequest('/sanctum/csrf-cookie', {
    skipUnauthorizedHandler: true,
  })
}

async function createApiError(response) {
  let message = `Request failed with status ${response.status}`
  const rawText = await response.text()

  if (!rawText) {
    const error = new Error(message)
    error.status = response.status
    return error
  }

  try {
    const payload = JSON.parse(rawText)
    message = payload.message || getValidationMessage(payload.errors) || message

    const error = new Error(message)
    error.status = response.status
    error.errors = payload.errors || null
    error.payload = payload
    return error
  } catch {
    message = rawText
  }

  const error = new Error(message)
  error.status = response.status
  return error
}

function getValidationMessage(errors) {
  if (!errors || typeof errors !== 'object') {
    return ''
  }

  const firstField = Object.values(errors)[0]
  return Array.isArray(firstField) ? firstField[0] : ''
}

export function extractDownloadFileName(contentDisposition) {
  if (!contentDisposition) {
    return 'employees.csv'
  }

  const match = contentDisposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i)
  return match ? decodeURIComponent(match[1].replace(/"/g, '').trim()) : 'employees.csv'
}

function readCookie(name) {
  const cookieValue = document.cookie
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${name}=`))

  return cookieValue ? cookieValue.slice(name.length + 1) : ''
}
