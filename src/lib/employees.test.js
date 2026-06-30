import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  buildEmployeeExportQuery,
  buildEmployeeListQuery,
  clearKnownDepartments,
  employeeToForm,
  extractDepartmentsFromEmployees,
  toEmployeePayload,
} from './employees'

let apiRequest

beforeEach(() => {
  vi.resetModules()
  apiRequest = vi.fn()
  vi.doMock('./api', () => ({ apiRequest }))
})

afterEach(() => {
  vi.doUnmock('./api')
})

describe('employee query builders', () => {
  it('builds a paginated list query from active filters', () => {
    expect(
      buildEmployeeListQuery({
        search: 'Alicia',
        departmentId: 'dept-1',
        isActive: '1',
        page: 2,
        perPage: 25,
        sort: 'email',
        direction: 'asc',
      }),
    ).toBe('search=Alicia&is_active=1&department_id=dept-1&page=2&per_page=25&sort=email&direction=asc')
  })

  it('builds an export query without pagination fields', () => {
    expect(buildEmployeeExportQuery({ search: 'HR', isActive: '0' })).toBe('search=HR&is_active=0')
  })
})

describe('employee transformations', () => {
  it('extracts unique departments from employee data', () => {
    const departments = extractDepartmentsFromEmployees([
      { department: { id: '2', code: 'OPS', name: 'Operations' } },
      { department: { id: '1', code: 'FIN', name: 'Finance' } },
      { department: { id: '2', code: 'OPS', name: 'Operations' } },
    ])

    expect(departments).toEqual([
      { id: '1', code: 'FIN', name: 'Finance' },
      { id: '2', code: 'OPS', name: 'Operations' },
    ])
  })

  it('maps an employee form into the backend payload shape', () => {
    expect(
      toEmployeePayload({
        employee_code: ' EMP-1 ',
        first_name: ' Ayu ',
        last_name: ' Pratama ',
        email: ' ayu@example.com ',
        phone: ' ',
        department_id: ' dept-uuid ',
        position: ' Engineer ',
        is_active: 1,
      }),
    ).toEqual({
      employee_code: 'EMP-1',
      first_name: 'Ayu',
      last_name: 'Pratama',
      email: 'ayu@example.com',
      phone: null,
      department_id: 'dept-uuid',
      position: 'Engineer',
      is_active: true,
    })
  })

  it('maps employee detail data back into editable form fields', () => {
    expect(
      employeeToForm({
        employee_code: 'EMP-1',
        first_name: 'Ayu',
        last_name: 'Pratama',
        email: 'ayu@example.com',
        phone: '08123',
        position: 'Engineer',
        is_active: true,
        department: { id: 'dept-uuid' },
      }),
    ).toEqual({
      employee_code: 'EMP-1',
      first_name: 'Ayu',
      last_name: 'Pratama',
      email: 'ayu@example.com',
      phone: '08123',
      department_id: 'dept-uuid',
      position: 'Engineer',
      is_active: true,
    })
  })
})

describe('department cache updates', () => {
  beforeEach(() => {
    clearKnownDepartments()
  })

  it('replaces inferred departments with the department directory response', async () => {
    const employeesModule = await import('./employees')

    apiRequest
      .mockResolvedValueOnce({
        data: [
          {
            department: { id: 'dept-legacy', code: 'OPS', name: 'Operations' },
          },
        ],
      })
      .mockResolvedValueOnce({
        data: [{ id: 'dept-1', code: 'FIN', name: 'Finance' }],
      })

    await employeesModule.fetchEmployees('token')
    expect(employeesModule.getKnownDepartments()).toEqual([{ id: 'dept-legacy', code: 'OPS', name: 'Operations' }])

    await employeesModule.fetchDepartments('token')

    expect(employeesModule.getKnownDepartments()).toEqual([{ id: 'dept-1', code: 'FIN', name: 'Finance' }])
  })

  it('keeps the cached directory in sync after create, update, and delete', async () => {
    const employeesModule = await import('./employees')

    apiRequest
      .mockResolvedValueOnce({
        data: [{ id: 'dept-1', code: 'FIN', name: 'Finance' }],
      })
      .mockResolvedValueOnce({
        data: { id: 'dept-2', code: 'HR', name: 'Human Resources' },
      })
      .mockResolvedValueOnce({
        data: { id: 'dept-2', code: 'HR', name: 'People Operations' },
      })
      .mockResolvedValueOnce(null)

    await employeesModule.fetchDepartments('token')
    await employeesModule.createDepartment('token', { code: 'HR', name: 'Human Resources' })

    expect(employeesModule.getKnownDepartments()).toEqual([
      { id: 'dept-1', code: 'FIN', name: 'Finance' },
      { id: 'dept-2', code: 'HR', name: 'Human Resources' },
    ])

    await employeesModule.updateDepartment('token', 'dept-2', { code: 'HR', name: 'People Operations' })

    expect(employeesModule.getKnownDepartments()).toEqual([
      { id: 'dept-1', code: 'FIN', name: 'Finance' },
      { id: 'dept-2', code: 'HR', name: 'People Operations' },
    ])

    await employeesModule.deleteDepartment('token', 'dept-1')

    expect(employeesModule.getKnownDepartments()).toEqual([{ id: 'dept-2', code: 'HR', name: 'People Operations' }])
  })

  it('clears cached departments on reset', async () => {
    const employeesModule = await import('./employees')

    apiRequest.mockResolvedValueOnce({
      data: [{ id: 'dept-1', code: 'FIN', name: 'Finance' }],
    })

    await employeesModule.fetchDepartments('token')
    expect(employeesModule.getKnownDepartments()).toEqual([{ id: 'dept-1', code: 'FIN', name: 'Finance' }])

    employeesModule.clearKnownDepartments()

    expect(employeesModule.getKnownDepartments()).toEqual([])
  })
})
