import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import DepartmentsListView from './DepartmentsListView.vue'

const push = vi.fn()
const route = reactive({
  fullPath: '/departments',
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

const deleteDepartment = vi.fn()
const fetchDepartments = vi.fn()
const setFlash = vi.fn()

vi.mock('../lib/employees', () => ({
  deleteDepartment: (...args) => deleteDepartment(...args),
  fetchDepartments: (...args) => fetchDepartments(...args),
}))

vi.mock('../lib/flash', () => ({
  setFlash: (...args) => setFlash(...args),
}))

describe('DepartmentsListView', () => {
  afterEach(() => {
    while (wrappers.length > 0) {
      wrappers.pop().unmount()
    }
  })

  beforeEach(() => {
    push.mockReset()
    expireSession.mockReset()
    deleteDepartment.mockReset()
    fetchDepartments.mockReset()
    setFlash.mockReset()
    route.fullPath = '/departments'
    window.confirm = vi.fn(() => true)
  })

  it('expires the session and redirects on a 401 response', async () => {
    fetchDepartments.mockRejectedValue({ status: 401 })

    mountView()
    await flushPromises()

    expect(expireSession).toHaveBeenCalledTimes(1)
    expect(push).toHaveBeenCalledWith({
      name: 'login',
      query: { redirect: '/departments' },
    })
  })

  it('removes a department from the rendered list after a successful delete', async () => {
    fetchDepartments.mockResolvedValue([
      { id: 'dept-1', code: 'FIN', name: 'Finance', updated_at: '2026-06-30T07:00:00.000000Z' },
      { id: 'dept-2', code: 'HR', name: 'Human Resources', updated_at: '2026-06-30T07:00:00.000000Z' },
    ])
    deleteDepartment.mockResolvedValue(null)

    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('.text-button--danger').trigger('click')
    await flushPromises()

    expect(deleteDepartment).toHaveBeenCalledWith('token', 'dept-1')
    expect(setFlash).toHaveBeenCalledWith('Department Finance deleted successfully.')
    expect(wrapper.text()).not.toContain('Finance')
    expect(wrapper.text()).toContain('Human Resources')
  })

  it('shows an error banner when delete fails without expiring the session', async () => {
    fetchDepartments.mockResolvedValue([
      { id: 'dept-1', code: 'FIN', name: 'Finance', updated_at: '2026-06-30T07:00:00.000000Z' },
    ])
    deleteDepartment.mockRejectedValue(new Error('Unable to delete department.'))

    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('.text-button--danger').trigger('click')
    await flushPromises()

    expect(expireSession).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Unable to delete department.')
    expect(wrapper.text()).toContain('Finance')
  })
})

function mountView() {
  const wrapper = mount(DepartmentsListView)
  wrappers.push(wrapper)
  return wrapper
}
