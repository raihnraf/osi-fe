import { apiRequest } from './api'

const knownDepartments = new Map()

export function clearKnownDepartments() {
  knownDepartments.clear()
}

export async function fetchEmployees(token, filters = {}) {
  const response = await apiRequest(`/api/employees?${buildEmployeeListQuery(filters)}`, {
    token,
  })

  mergeKnownDepartments(extractDepartmentsFromEmployees(response?.data || []))
  return response
}

export async function exportEmployees(token, filters = {}) {
  return apiRequest(`/api/employees/export?${buildEmployeeExportQuery(filters)}`, {
    token,
    responseType: 'blob',
  })
}

export async function fetchEmployee(token, employeeId) {
  const response = await apiRequest(`/api/employees/${employeeId}`, { token })
  const employee = response?.data || response

  if (employee?.department) {
    mergeKnownDepartments([employee.department])
  }

  return employee
}

export async function createEmployee(token, payload) {
  const response = await apiRequest('/api/employees', {
    method: 'POST',
    token,
    body: payload,
  })

  return response?.data || response
}

export async function updateEmployee(token, employeeId, payload) {
  const response = await apiRequest(`/api/employees/${employeeId}`, {
    method: 'PUT',
    token,
    body: payload,
  })

  return response?.data || response
}

export async function deleteEmployee(token, employeeId) {
  return apiRequest(`/api/employees/${employeeId}`, {
    method: 'DELETE',
    token,
  })
}

export async function fetchDepartments(token) {
  const response = await apiRequest('/api/departments', { token })
  const departments = response?.data || []
  replaceKnownDepartments(departments)
  return departments
}

export async function fetchDepartment(token, departmentId) {
  const response = await apiRequest(`/api/departments/${departmentId}`, { token })
  const department = response?.data || response

  if (department?.id) {
    mergeKnownDepartments([department])
  }

  return department
}

export async function createDepartment(token, payload) {
  const response = await apiRequest('/api/departments', {
    method: 'POST',
    token,
    body: payload,
  })
  const department = response?.data || response

  if (department?.id) {
    mergeKnownDepartments([department])
  }

  return department
}

export async function updateDepartment(token, departmentId, payload) {
  const response = await apiRequest(`/api/departments/${departmentId}`, {
    method: 'PUT',
    token,
    body: payload,
  })
  const department = response?.data || response

  if (department?.id) {
    mergeKnownDepartments([department])
  }

  return department
}

export async function deleteDepartment(token, departmentId) {
  const response = await apiRequest(`/api/departments/${departmentId}`, {
    method: 'DELETE',
    token,
  })

  knownDepartments.delete(departmentId)
  return response
}

export async function hydrateKnownDepartments(token) {
  if (knownDepartments.size > 0) {
    return getKnownDepartments()
  }

  try {
    await fetchDepartments(token)
  } catch {
    // Fallback if the endpoint is not available or errors out
    const response = await fetchEmployees(token, {
      perPage: 100,
      sort: 'first_name',
      direction: 'asc',
    })
    mergeKnownDepartments(extractDepartmentsFromEmployees(response?.data || []))
  }

  return getKnownDepartments()
}

export function getKnownDepartments() {
  return Array.from(knownDepartments.values()).sort((left, right) => left.name.localeCompare(right.name))
}

export function buildEmployeeListQuery(filters = {}) {
  const params = baseQueryParams(filters)

  params.set('page', String(filters.page || 1))
  params.set('per_page', String(filters.perPage || 10))
  params.set('sort', filters.sort || 'created_at')
  params.set('direction', filters.direction || 'desc')

  return params.toString()
}

export function buildEmployeeExportQuery(filters = {}) {
  return baseQueryParams(filters).toString()
}

export function createEmptyEmployeeForm() {
  return {
    employee_code: '',
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    department_id: '',
    position: '',
    is_active: true,
  }
}

export function employeeToForm(employee) {
  return {
    employee_code: employee?.employee_code || '',
    first_name: employee?.first_name || '',
    last_name: employee?.last_name || '',
    email: employee?.email || '',
    phone: employee?.phone || '',
    department_id: employee?.department?.id || '',
    position: employee?.position || '',
    is_active: Boolean(employee?.is_active),
  }
}

export function toEmployeePayload(form) {
  return {
    employee_code: form.employee_code.trim(),
    first_name: form.first_name.trim(),
    last_name: form.last_name.trim(),
    email: form.email.trim(),
    phone: form.phone.trim() || null,
    department_id: form.department_id.trim(),
    position: form.position.trim(),
    is_active: Boolean(form.is_active),
  }
}

export function extractDepartmentsFromEmployees(employees = []) {
  const departments = new Map()

  for (const employee of employees) {
    if (employee?.department?.id) {
      departments.set(employee.department.id, employee.department)
    }
  }

  return Array.from(departments.values()).sort((left, right) => left.name.localeCompare(right.name))
}

function mergeKnownDepartments(departments = []) {
  for (const department of departments) {
    if (department?.id) {
      knownDepartments.set(department.id, department)
    }
  }
}

function replaceKnownDepartments(departments = []) {
  clearKnownDepartments()
  mergeKnownDepartments(departments)
}

function baseQueryParams(filters = {}) {
  const params = new URLSearchParams()

  if (filters.search?.trim()) {
    params.set('search', filters.search.trim())
  }

  if (filters.isActive !== '' && filters.isActive !== undefined && filters.isActive !== null) {
    params.set('is_active', String(filters.isActive))
  }

  if (filters.departmentId?.trim()) {
    params.set('department_id', filters.departmentId.trim())
  }

  return params
}
