const authTokenKey = 'employee-management-token'

export function getStoredToken() {
  return window.localStorage.getItem(authTokenKey) || ''
}

export function storeToken(token) {
  window.localStorage.setItem(authTokenKey, token)
}

export function clearStoredToken() {
  window.localStorage.removeItem(authTokenKey)
}
