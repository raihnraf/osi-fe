import { flushPromises, mount } from '@vue/test-utils'
import { reactive } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import EmployeesListView from './EmployeesListView.vue'

const push = vi.fn()
const replace = vi.fn()
const route = reactive({
  query: {},
  fullPath: '/employees',
})
const wrappers = []

vi.mock('vue-router', () => ({
  RouterLink: {
    template: '<a><slot /></a>',
  },
  useRoute: () => route,
  useRouter: () => ({ push, replace }),
}))

vi.mock('../lib/auth', () => ({
  useAuth: () => ({
    state: {
      token: 'token',
    },
  }),
  expireSession: vi.fn(),
}))

const deleteEmployee = vi.fn()
const exportEmployees = vi.fn()
const fetchEmployees = vi.fn()
const getKnownDepartments = vi.fn(() => [])
const hydrateKnownDepartments = vi.fn(() => Promise.resolve([]))

vi.mock('../lib/employees', () => ({
  deleteEmployee: (...args) => deleteEmployee(...args),
  exportEmployees: (...args) => exportEmployees(...args),
  fetchEmployees: (...args) => fetchEmployees(...args),
  getKnownDepartments: (...args) => getKnownDepartments(...args),
  hydrateKnownDepartments: (...args) => hydrateKnownDepartments(...args),
}))

vi.mock('../lib/flash', () => ({
  setFlash: vi.fn(),
}))

describe('EmployeesListView', () => {
  afterEach(() => {
    while (wrappers.length > 0) {
      wrappers.pop().unmount()
    }
  })

  beforeEach(() => {
    push.mockReset()
    replace.mockReset()
    deleteEmployee.mockReset()
    exportEmployees.mockReset()
    fetchEmployees.mockReset()
    getKnownDepartments.mockClear()
    hydrateKnownDepartments.mockClear()
    route.query = {}
    route.fullPath = '/employees'
    window.confirm = vi.fn(() => true)
  })

  it('shows an empty state when the backend returns no employees', async () => {
    fetchEmployees.mockResolvedValue({
      data: [],
      meta: { current_page: 1, from: 0, to: 0, total: 0, last_page: 1 },
    })

    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain('No employees found')
    expect(fetchEmployees).toHaveBeenCalledTimes(1)
  })

  it('hydrates filters and pagination from the URL query', async () => {
    route.query = {
      search: 'Ayu',
      department_id: 'dept-1',
      is_active: '1',
      per_page: '25',
      sort: 'email',
      direction: 'asc',
      page: '2',
    }

    getKnownDepartments.mockReturnValueOnce([{ id: 'dept-1', name: 'IT' }])

    fetchEmployees.mockResolvedValue({
      data: [],
      meta: { current_page: 2, from: 0, to: 0, total: 0, last_page: 2 },
    })

    const wrapper = mountView()
    await flushPromises()

    expect(fetchEmployees).toHaveBeenCalledWith('token', {
      search: 'Ayu',
      departmentId: 'dept-1',
      isActive: '1',
      perPage: 25,
      sort: 'email',
      direction: 'asc',
      page: 2,
    })
    expect(wrapper.find('input[type="search"]').element.value).toBe('Ayu')
    expect(wrapper.find('select').element.value).toBe('dept-1')
  })

  it('pushes URL query updates when filters are applied', async () => {
    push.mockImplementation(async (location) => {
      route.query = location.query || {}
    })

    fetchEmployees
      .mockResolvedValueOnce({
        data: [],
        meta: { current_page: 1, from: 0, to: 0, total: 0, last_page: 1 },
      })
      .mockResolvedValueOnce({
        data: [],
        meta: { current_page: 1, from: 0, to: 0, total: 0, last_page: 1 },
      })

    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('input[type="search"]').setValue('Nadia')
    await wrapper.find('form').trigger('submit.prevent')
    await flushPromises()

    expect(push).toHaveBeenCalledWith({
      name: 'employees',
      query: {
        search: 'Nadia',
      },
    })
    expect(fetchEmployees).toHaveBeenLastCalledWith('token', {
      search: 'Nadia',
      departmentId: '',
      isActive: '',
      perPage: 10,
      sort: 'created_at',
      direction: 'desc',
      page: 1,
    })
  })

  it('pushes pagination state into the URL when moving to the next page', async () => {
    push.mockImplementation(async (location) => {
      route.query = location.query || {}
    })

    fetchEmployees
      .mockResolvedValueOnce({
        data: [
          {
            id: 'emp-1',
            employee_code: 'EMP-1',
            first_name: 'Ayu',
            last_name: 'Pratama',
            email: 'ayu@example.com',
            phone: '08123',
            position: 'Engineer',
            is_active: true,
            department: { id: 'dept-1', name: 'IT' },
            updated_at: '2026-06-30T07:00:00.000000Z',
          },
        ],
        meta: { current_page: 1, from: 1, to: 10, total: 12, last_page: 2 },
      })
      .mockResolvedValueOnce({
        data: [],
        meta: { current_page: 2, from: 11, to: 12, total: 12, last_page: 2 },
      })

    const wrapper = mountView()
    await flushPromises()

    await wrapper.findAll('.pagination__actions button')[1].trigger('click')
    await flushPromises()

    expect(push).toHaveBeenCalledWith({
      name: 'employees',
      query: {
        page: '2',
      },
    })
    expect(fetchEmployees).toHaveBeenLastCalledWith('token', {
      search: '',
      departmentId: '',
      isActive: '',
      perPage: 10,
      sort: 'created_at',
      direction: 'desc',
      page: 2,
    })
  })

  it('deletes an employee and removes it from the rendered list', async () => {
    fetchEmployees
      .mockResolvedValueOnce({
        data: [
          {
            id: 'emp-1',
            employee_code: 'EMP-1',
            first_name: 'Ayu',
            last_name: 'Pratama',
            email: 'ayu@example.com',
            phone: '08123',
            position: 'Engineer',
            is_active: true,
            department: { id: 'dept-1', name: 'IT' },
            updated_at: '2026-06-30T07:00:00.000000Z',
          },
        ],
        meta: { current_page: 1, from: 1, to: 1, total: 1, last_page: 1 },
      })
      .mockResolvedValueOnce({
        data: [],
        meta: { current_page: 1, from: 0, to: 0, total: 0, last_page: 1 },
      })

    deleteEmployee.mockResolvedValue({ message: 'Employee deleted successfully' })

    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('.text-button--danger').trigger('click')
    await flushPromises()

    expect(deleteEmployee).toHaveBeenCalledWith('token', 'emp-1')
    expect(wrapper.text()).toContain('No employees found')
  })

  it('downloads the exported csv file', async () => {
    fetchEmployees.mockResolvedValue({
      data: [],
      meta: { current_page: 1, from: 0, to: 0, total: 0, last_page: 1 },
    })
    exportEmployees.mockResolvedValue({
      blob: new Blob(['employee_code\nEMP-1'], { type: 'text/csv' }),
      fileName: 'team.csv',
    })

    const originalCreateElement = document.createElement.bind(document)
    const anchor = originalCreateElement('a')
    const clickSpy = vi.spyOn(anchor, 'click').mockImplementation(() => {})
    const createElementSpy = vi.spyOn(document, 'createElement').mockImplementation((tagName, options) => {
      if (tagName === 'a') {
        return anchor
      }

      return originalCreateElement(tagName, options)
    })

    const createObjectURL = vi.fn(() => 'blob:employees')
    const revokeObjectURL = vi.fn()

    window.URL.createObjectURL = createObjectURL
    window.URL.revokeObjectURL = revokeObjectURL

    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('.button--success').trigger('click')
    await flushPromises()

    expect(exportEmployees).toHaveBeenCalledWith('token', {
      search: '',
      departmentId: '',
      isActive: '',
      perPage: 10,
      sort: 'created_at',
      direction: 'desc',
    })
    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(anchor.download).toBe('team.csv')
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:employees')

    createElementSpy.mockRestore()
    clickSpy.mockRestore()
  })
})

function mountView() {
  const wrapper = mount(EmployeesListView)
  wrappers.push(wrapper)
  return wrapper
}
