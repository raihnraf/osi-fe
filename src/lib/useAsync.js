import { ref, getCurrentInstance } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { expireSession } from './auth'

export function useAsync(asyncFn) {
  let router = null
  let route = null

  if (getCurrentInstance()) {
    try {
      router = useRouter()
      route = useRoute()
    } catch {
      // Suppress if called outside Vue setup context
    }
  }

  const isLoading = ref(false)
  const error = ref('')
  const fieldErrors = ref({})
  let activeRequestId = 0

  const execute = async (...args) => {
    const requestId = ++activeRequestId
    isLoading.value = true
    error.value = ''
    fieldErrors.value = {}

    // Support both pre-bound async function or passing one dynamically as the first argument
    const targetFn = typeof args[0] === 'function' ? args.shift() : asyncFn

    if (!targetFn) {
      isLoading.value = false
      throw new Error('No async function provided to useAsync')
    }

    try {
      const result = await targetFn(...args)
      if (requestId === activeRequestId) {
        isLoading.value = false
      }
      return result
    } catch (err) {
      if (requestId === activeRequestId) {
        isLoading.value = false
        error.value = err.message || 'Request failed.'
        fieldErrors.value = err.errors || {}

        if (err?.status === 401) {
          expireSession()
          if (router && route) {
            router.push({
              name: 'login',
              query: { redirect: route.fullPath },
            })
          }
        }
      }
      throw err
    }
  }

  return {
    isLoading,
    error,
    fieldErrors,
    execute,
  }
}
