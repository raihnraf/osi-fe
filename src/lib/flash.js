import { reactive } from 'vue'

const state = reactive({
  message: '',
  type: 'success',
})

export function useFlash() {
  return state
}

export function setFlash(message, type = 'success') {
  state.message = message
  state.type = type
}

export function clearFlash() {
  state.message = ''
}
