<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuth } from '../lib/auth'
import { deleteEmployee, exportEmployees, fetchEmployees, getKnownDepartments, hydrateKnownDepartments } from '../lib/employees'
import { setFlash } from '../lib/flash'
import { formatDateTime, formatEmployeeName } from '../lib/formatters'
import { useAsync } from '../lib/useAsync'

const DEFAULT_FILTERS = Object.freeze({
  search: '',
  departmentId: '',
  isActive: '',
  perPage: 10,
  sort: 'created_at',
  direction: 'desc',
})

const ALLOWED_PER_PAGE = [10, 25, 50]
const ALLOWED_SORTS = ['created_at', 'employee_code', 'first_name', 'email']
const ALLOWED_DIRECTIONS = ['desc', 'asc']

const route = useRoute()
const router = useRouter()
const { state } = useAuth()

const loadTask = useAsync()
const exportTask = useAsync()
const deleteTask = useAsync()

const filters = reactive({ ...DEFAULT_FILTERS })

const pagination = reactive({
  page: 1,
  from: 0,
  to: 0,
  total: 0,
  lastPage: 1,
})

const employees = ref([])
const departments = ref([])
const deletingEmployeeId = ref('')

const isLoading = loadTask.isLoading
const isExporting = exportTask.isLoading
const errorMessage = computed(() => loadTask.error.value || exportTask.error.value || deleteTask.error.value)

const hasActiveFilters = computed(() => Boolean(filters.search || filters.departmentId || filters.isActive !== ''))
const resultSummary = computed(() => {
  if (isLoading.value) {
    return 'Loading employees.'
  }

  if (!employees.value.length) {
    return hasActiveFilters.value ? 'No employees matched the current filters.' : 'No employees are available yet.'
  }

  return `Showing ${pagination.from} to ${pagination.to} of ${pagination.total} employees.`
})

onMounted(async () => {
  applyRouteQuery(route.query)
  try {
    await hydrateKnownDepartments(state.token)
  } catch {
    // Ignore and let loadEmployees handle potential Auth failures
  }
  await loadEmployees()
})

watch(
  () => route.query,
  async (query, previousQuery) => {
    if (serializeQuery(query) === serializeQuery(previousQuery)) {
      return
    }

    applyRouteQuery(query)
    await loadEmployees()
  },
)

async function loadEmployees({ resetPage = false } = {}) {
  if (resetPage) {
    pagination.page = 1
  }

  try {
    const response = await loadTask.execute(() => fetchEmployees(state.token, {
      ...filters,
      page: pagination.page,
    }))

    if (response) {
      employees.value = Array.isArray(response.data) ? response.data : []
      departments.value = getKnownDepartments()
      syncPagination(response.meta)
    }
  } catch {
    // Error is set in loadTask.error (mapped to errorMessage)
  }
}

async function handleExport() {
  try {
    const response = await exportTask.execute(() => exportEmployees(state.token, filters))
    if (response) {
      const url = window.URL.createObjectURL(response.blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = response.fileName || 'employees.csv'
      anchor.click()
      window.URL.revokeObjectURL(url)
    }
  } catch {
    // Error is set in exportTask.error (mapped to errorMessage)
  }
}

async function handleDelete(employee) {
  const label = formatEmployeeName(employee)

  if (!window.confirm(`Delete ${label}?`)) {
    return
  }

  deletingEmployeeId.value = employee.id

  const previousEmployees = employees.value.slice()
  const previousPagination = { ...pagination }

  employees.value = employees.value.filter((item) => item.id !== employee.id)
  pagination.total = Math.max(0, pagination.total - 1)
  pagination.to = Math.max(pagination.from, pagination.to - 1)

  try {
    await deleteTask.execute(() => deleteEmployee(state.token, employee.id))

    if (employees.value.length === 0 && pagination.page > 1) {
      pagination.page -= 1
    }

    const nextQuery = buildRouteQueryFromState()

    if (serializeQuery(nextQuery) === serializeQuery(route.query)) {
      await loadEmployees()
    } else {
      await router.replace({
        name: 'employees',
        query: nextQuery,
      })
    }

    setFlash(`${label} deleted successfully.`)
  } catch {
    employees.value = previousEmployees
    Object.assign(pagination, previousPagination)
    // Error is set in deleteTask.error (mapped to errorMessage)
  } finally {
    deletingEmployeeId.value = ''
  }
}

function resetFilters() {
  Object.assign(filters, DEFAULT_FILTERS)
  updateRouteFromState({ resetPage: true })
}

function refreshEmployees() {
  loadEmployees()
}

function applyFilters() {
  updateRouteFromState({ resetPage: true })
}

function goToPage(page) {
  if (page < 1 || page > pagination.lastPage || page === pagination.page) {
    return
  }

  pagination.page = page
  updateRouteFromState()
}

function syncPagination(meta = {}) {
  pagination.page = Number(meta.current_page || pagination.page)
  pagination.from = Number(meta.from || 0)
  pagination.to = Number(meta.to || 0)
  pagination.total = Number(meta.total || employees.value.length)
  pagination.lastPage = Number(meta.last_page || 1)
}

function updateRouteFromState({ resetPage = false } = {}) {
  if (resetPage) {
    pagination.page = 1
  }

  const nextQuery = buildRouteQueryFromState()

  if (serializeQuery(nextQuery) === serializeQuery(route.query)) {
    loadEmployees()
    return
  }

  router.push({
    name: 'employees',
    query: nextQuery,
  })
}

function applyRouteQuery(query = {}) {
  const routeState = parseRouteQuery(query)

  Object.assign(filters, routeState.filters)
  pagination.page = routeState.page
}

function parseRouteQuery(query = {}) {
  return {
    filters: {
      search: readQueryValue(query.search).trim(),
      departmentId: readQueryValue(query.department_id).trim(),
      isActive: parseActiveValue(query.is_active),
      perPage: parsePerPageValue(query.per_page),
      sort: parseSortValue(query.sort),
      direction: parseDirectionValue(query.direction),
    },
    page: parsePageValue(query.page),
  }
}

function buildRouteQueryFromState() {
  const query = {}

  if (filters.search.trim()) {
    query.search = filters.search.trim()
  }

  if (filters.departmentId.trim()) {
    query.department_id = filters.departmentId.trim()
  }

  if (filters.isActive !== '') {
    query.is_active = filters.isActive
  }

  if (Number(filters.perPage) !== DEFAULT_FILTERS.perPage) {
    query.per_page = String(filters.perPage)
  }

  if (filters.sort !== DEFAULT_FILTERS.sort) {
    query.sort = filters.sort
  }

  if (filters.direction !== DEFAULT_FILTERS.direction) {
    query.direction = filters.direction
  }

  if (pagination.page > 1) {
    query.page = String(pagination.page)
  }

  return query
}

function serializeQuery(query = {}) {
  const routeState = parseRouteQuery(query)
  return JSON.stringify({
    ...buildRouteQuery(routeState.filters, routeState.page),
  })
}

function buildRouteQuery(currentFilters, page) {
  const query = {}

  if (currentFilters.search) {
    query.search = currentFilters.search
  }

  if (currentFilters.departmentId) {
    query.department_id = currentFilters.departmentId
  }

  if (currentFilters.isActive !== '') {
    query.is_active = currentFilters.isActive
  }

  if (currentFilters.perPage !== DEFAULT_FILTERS.perPage) {
    query.per_page = String(currentFilters.perPage)
  }

  if (currentFilters.sort !== DEFAULT_FILTERS.sort) {
    query.sort = currentFilters.sort
  }

  if (currentFilters.direction !== DEFAULT_FILTERS.direction) {
    query.direction = currentFilters.direction
  }

  if (page > 1) {
    query.page = String(page)
  }

  return query
}

function readQueryValue(value) {
  if (Array.isArray(value)) {
    return String(value[0] || '')
  }

  return value == null ? '' : String(value)
}

function parsePageValue(value) {
  const parsedValue = Number(readQueryValue(value))
  return Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : 1
}

function parsePerPageValue(value) {
  const parsedValue = Number(readQueryValue(value))
  return ALLOWED_PER_PAGE.includes(parsedValue) ? parsedValue : DEFAULT_FILTERS.perPage
}

function parseSortValue(value) {
  const parsedValue = readQueryValue(value)
  return ALLOWED_SORTS.includes(parsedValue) ? parsedValue : DEFAULT_FILTERS.sort
}

function parseDirectionValue(value) {
  const parsedValue = readQueryValue(value)
  return ALLOWED_DIRECTIONS.includes(parsedValue) ? parsedValue : DEFAULT_FILTERS.direction
}

function parseActiveValue(value) {
  const parsedValue = readQueryValue(value)
  return parsedValue === '1' || parsedValue === '0' ? parsedValue : ''
}
</script>

<template>
  <section class="panel" :aria-busy="isLoading ? 'true' : 'false'" aria-labelledby="employees-list-title">
    <div class="section-heading section-heading--split">
      <div>
        <p class="eyebrow">Directory</p>
        <h2 id="employees-list-title">Employee List</h2>
        <p class="section-copy">Manage the real backend records exposed by the Laravel employee API.</p>
      </div>

      <RouterLink :to="{ name: 'employee-create' }" class="button button--primary button-link">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="button-icon"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>Add Employee
      </RouterLink>
    </div>

    <form class="toolbar" aria-describedby="employees-results-summary" @submit.prevent="applyFilters">
      <label class="field field--search">
        <span>Search</span>
        <input v-model="filters.search" type="search" placeholder="Name, code, email, or position" />
      </label>

      <label class="field">
        <span>Department</span>
        <select v-model="filters.departmentId" @change="applyFilters">
          <option value="">All</option>
          <option v-for="department in departments" :key="department.id" :value="department.id">
            {{ department.name }}
          </option>
        </select>
      </label>

      <label class="field">
        <span>Status</span>
        <select v-model="filters.isActive" @change="applyFilters">
          <option value="">All</option>
          <option value="1">Active</option>
          <option value="0">Inactive</option>
        </select>
      </label>

      <label class="field">
        <span>Per Page</span>
        <select v-model="filters.perPage" @change="applyFilters">
          <option :value="10">10</option>
          <option :value="25">25</option>
          <option :value="50">50</option>
        </select>
      </label>

      <label class="field">
        <span>Sort</span>
        <select v-model="filters.sort" @change="applyFilters">
          <option value="created_at">Created At</option>
          <option value="employee_code">Employee Code</option>
          <option value="first_name">First Name</option>
          <option value="email">Email</option>
        </select>
      </label>

      <label class="field">
        <span>Direction</span>
        <select v-model="filters.direction" @change="applyFilters">
          <option value="desc">Descending</option>
          <option value="asc">Ascending</option>
        </select>
      </label>

      <div class="toolbar__actions">
        <button class="button button--primary" type="submit" :disabled="isLoading">
          {{ isLoading ? 'Loading...' : 'Apply Filters' }}
        </button>
        <button class="button button--ghost" type="button" :disabled="isLoading" @click="refreshEmployees">
          Refresh
        </button>
        <button class="button button--success" type="button" :disabled="isExporting" @click="handleExport">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="button-icon"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          {{ isExporting ? 'Exporting...' : 'Export CSV' }}
        </button>
      </div>
    </form>

    <p id="employees-results-summary" class="sr-only" aria-live="polite">{{ resultSummary }}</p>

    <p v-if="errorMessage" class="banner banner--error" role="alert">{{ errorMessage }}</p>

    <div v-if="isLoading" class="table-skeleton" role="status" aria-live="polite">
      <span class="sr-only">Loading employees.</span>
      <div v-for="index in 5" :key="index" class="skeleton-row">
        <span class="skeleton-block skeleton-block--wide"></span>
        <span class="skeleton-block"></span>
        <span class="skeleton-block"></span>
        <span class="skeleton-block"></span>
      </div>
    </div>

    <div v-else-if="!employees.length" class="empty-card" role="status">
      <h3>No employees found</h3>
      <p class="section-copy">
        {{ hasActiveFilters ? 'Try adjusting the current filters or clear them to see more results.' : 'Create the first employee record from the live backend.' }}
      </p>
      <div class="toolbar__actions">
        <button v-if="hasActiveFilters" class="button button--ghost" type="button" @click="resetFilters">
          Clear Filters
        </button>
        <RouterLink :to="{ name: 'employee-create' }" class="button button--primary button-link">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="button-icon"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>Add Employee
        </RouterLink>
      </div>
    </div>

    <div v-else class="table-wrap">
      <table class="employee-table">
        <caption class="sr-only">Employee directory results with employee details and available actions.</caption>
        <thead>
          <tr>
            <th>Employee</th>
            <th>Code</th>
            <th>Department</th>
            <th>Position</th>
            <th>Contact</th>
            <th>Status</th>
            <th>Updated</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="employee in employees" :key="employee.id">
            <td>
              <div class="employee-name">{{ formatEmployeeName(employee) }}</div>
              <div class="employee-email">{{ employee.email }}</div>
            </td>
            <td>{{ employee.employee_code }}</td>
            <td>{{ employee.department?.name || '-' }}</td>
            <td>{{ employee.position || '-' }}</td>
            <td>{{ employee.phone || '-' }}</td>
            <td>
              <span :class="['status-pill', employee.is_active ? 'status-pill--active' : 'status-pill--inactive']">
                {{ employee.is_active ? 'Active' : 'Inactive' }}
              </span>
            </td>
            <td>{{ formatDateTime(employee.updated_at) }}</td>
            <td>
              <div class="row-actions">
                <RouterLink
                  :to="{ name: 'employee-detail', params: { id: employee.id } }"
                  class="text-button"
                  :aria-label="`View ${formatEmployeeName(employee)}`"
                >
                  View
                </RouterLink>
                <RouterLink
                  :to="{ name: 'employee-edit', params: { id: employee.id } }"
                  class="text-button"
                  :aria-label="`Edit ${formatEmployeeName(employee)}`"
                >
                  Edit
                </RouterLink>
                <button
                  class="text-button text-button--danger"
                  type="button"
                  :disabled="deletingEmployeeId === employee.id"
                  :aria-label="`Delete ${formatEmployeeName(employee)}`"
                  @click="handleDelete(employee)"
                >
                  {{ deletingEmployeeId === employee.id ? 'Deleting...' : 'Delete' }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer class="pagination">
      <p>
        Showing <strong>{{ pagination.from }}</strong> to <strong>{{ pagination.to }}</strong> of
        <strong>{{ pagination.total }}</strong> employees
      </p>

      <nav class="pagination__actions" aria-label="Employee list pagination">
        <button
          class="button button--ghost"
          type="button"
          :disabled="pagination.page <= 1 || isLoading"
          @click="goToPage(pagination.page - 1)"
        >
          Previous
        </button>
        <span>Page {{ pagination.page }} of {{ pagination.lastPage }}</span>
        <button
          class="button button--ghost"
          type="button"
          :disabled="pagination.page >= pagination.lastPage || isLoading"
          @click="goToPage(pagination.page + 1)"
        >
          Next
        </button>
      </nav>
    </footer>
  </section>
</template>
