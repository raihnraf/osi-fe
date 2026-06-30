import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DepartmentFormView from './DepartmentFormView.vue'

const push = vi.fn()
const route = reactive({
  params: {},
  fullPath: '/departments/new',
})
const wrappers = []

vi.mock('vue-router', () => ({
  RouterLink: {
    template: '<a><slot /></a>',
  },
  useRoute: () => route,
  useRouter: () => ({ push }),
}))

const expireSession = vi.fn()

vi.mock('../lib/auth', () => ({
  useAuth: () => ({
    state: {
      token: 'token',
    },
  }),
  expireSession: (...args) => expireSession(...args),
}))

const createDepartment = vi.fn()
const fetchDepartment = vi.fn()
const updateDepartment = vi.fn()

vi.mock('../lib/employees', () => ({
  createDepartment: (...args) => createDepartment(...args),
  fetchDepartment: (...args) => fetchDepartment(...args),
  updateDepartment: (...args) => updateDepartment(...args),
}))

vi.mock('../lib/flash', () => ({
  setFlash: vi.fn(),
}))

describe('DepartmentFormView', () => {
  afterEach(() => {
    while (wrappers.length > 0) {
      wrappers.pop().unmount()
    }
  })

  beforeEach(() => {
    push.mockReset()
    expireSession.mockReset()
    createDepartment.mockReset()
    fetchDepartment.mockReset()
    updateDepartment.mockReset()
    route.params = {}
    route.fullPath = '/departments/new'
  })

  it('expires the session and redirects when editing loads a 401 response', async () => {
    route.params = { id: 'dept-1' }
    route.fullPath = '/departments/dept-1/edit'
    fetchDepartment.mockRejectedValue({ status: 401 })

    mountView()
    await flushPromises()

    expect(expireSession).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith({
      name: 'login',
      query: { redirect: '/departments/dept-1/edit' },
    })
  })

  it('expires the session and redirects when saving returns a 401 response', async () => {
    createDepartment.mockRejectedValue({ status: 401 })

    const wrapper = mountView()
    const inputs = wrapper.findAll('input')

    await inputs[0].setValue('HR')
    await inputs[1].setValue('Human Resources')
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()

    expect(createDepartment).toHaveBeenCalledWith('token', {
      code: 'HR',
      name: 'Human Resources',
    })
    expect(expireSession).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith({
      name: 'login',
      query: { redirect: '/departments/new' },
    })
  })
})

function mountView() {
  const wrapper = mount(DepartmentFormView)
  wrappers.push(wrapper)
  return wrapper
}
