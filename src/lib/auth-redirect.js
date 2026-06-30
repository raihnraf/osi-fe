import { expireSession } from './auth'

export function redirectToLoginIfUnauthorized(error, route, router, message) {
  if (error?.status !== 401) {
    return false
  }

  expireSession(message)
  router.push({
    name: 'login',
    query: { redirect: route.fullPath },
  })
  return true
}
