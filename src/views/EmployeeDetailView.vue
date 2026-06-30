<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuth } from '../lib/auth'
import { deleteEmployee, fetchEmployee } from '../lib/employees'
import { setFlash } from '../lib/flash'
import { formatDateTime, formatEmployeeName } from '../lib/formatters'
import { useAsync } from '../lib/useAsync'

const route = useRoute()
const router = useRouter()
const { state } = useAuth()

const loadTask = useAsync()
const deleteTask = useAsync()

const employee = ref(null)

const isLoading = loadTask.isLoading
const isDeleting = deleteTask.isLoading
const errorMessage = computed(() => loadTask.error.value || deleteTask.error.value)

watch(
  () => route.params.id,
  () => {
    loadEmployee()
  },
  { immediate: true },
)

async function loadEmployee() {
  try {
    const data = await loadTask.execute(() => fetchEmployee(state.token, route.params.id))
    if (data) {
      employee.value = data
    }
  } catch {
    // Handled by loadTask.error (mapped to errorMessage)
  }
}

async function handleDelete() {
  if (!employee.value) {
    return
  }

  if (!window.confirm(`Delete ${formatEmployeeName(employee.value)}?`)) {
    return
  }

  try {
    await deleteTask.execute(() => deleteEmployee(state.token, employee.value.id))
    setFlash(`${formatEmployeeName(employee.value)} deleted successfully.`)
    router.push({ name: 'employees' })
  } catch {
    // Handled by deleteTask.error (mapped to errorMessage)
  }
}

function refreshEmployee() {
  loadEmployee()
}
</script>

<template>
  <section class="panel detail-panel" :aria-busy="isLoading ? 'true' : 'false'" aria-labelledby="employee-detail-title">
    <div class="section-heading section-heading--split">
      <div>
        <p class="eyebrow">Employee Detail</p>
        <h2 id="employee-detail-title" v-if="employee">{{ formatEmployeeName(employee) }}</h2>
        <h2 id="employee-detail-title" v-else>Employee Profile</h2>
        <p class="section-copy">Review the live record returned by `GET /api/employees/{id}`.</p>
      </div>

      <div class="toolbar__actions">
        <RouterLink class="button button--ghost button-link" :to="{ name: 'employees' }">Back</RouterLink>
        <button class="button button--ghost" type="button" :disabled="isLoading" @click="refreshEmployee">Refresh</button>
        <RouterLink
          v-if="employee"
          class="button button--secondary button-link"
          :to="{ name: 'employee-edit', params: { id: employee.id } }"
        >
          Edit
        </RouterLink>
        <button v-if="employee" class="button button--danger" type="button" :disabled="isDeleting" @click="handleDelete">
          {{ isDeleting ? 'Deleting...' : 'Delete' }}
        </button>
      </div>
    </div>

    <p v-if="errorMessage" class="banner banner--error" role="alert">{{ errorMessage }}</p>

    <div v-if="isLoading" class="detail-grid" role="status" aria-live="polite">
      <span class="sr-only">Loading employee details.</span>
      <div v-for="index in 8" :key="index" class="detail-card detail-card--skeleton">
        <span class="skeleton-block skeleton-block--label"></span>
        <span class="skeleton-block skeleton-block--wide"></span>
      </div>
    </div>

    <div v-else-if="!employee" class="empty-card" role="status">
      <h3>Employee not available</h3>
      <p class="section-copy">The record could not be loaded from the backend. Try refreshing or go back to the employee list.</p>
      <div class="toolbar__actions">
        <button class="button button--ghost" type="button" @click="refreshEmployee">Refresh</button>
        <RouterLink class="button button--primary button-link" :to="{ name: 'employees' }">Back to List</RouterLink>
      </div>
    </div>

    <dl v-else-if="employee" class="detail-grid">
      <div class="detail-card">
        <dt class="detail-label">Employee Code</dt>
        <dd><strong>{{ employee.employee_code }}</strong></dd>
      </div>
      <div class="detail-card">
        <dt class="detail-label">Department</dt>
        <dd><strong>{{ employee.department?.name || '-' }}</strong></dd>
      </div>
      <div class="detail-card">
        <dt class="detail-label">Email</dt>
        <dd><strong>{{ employee.email }}</strong></dd>
      </div>
      <div class="detail-card">
        <dt class="detail-label">Phone</dt>
        <dd><strong>{{ employee.phone || '-' }}</strong></dd>
      </div>
      <div class="detail-card">
        <dt class="detail-label">Position</dt>
        <dd><strong>{{ employee.position || '-' }}</strong></dd>
      </div>
      <div class="detail-card">
        <dt class="detail-label">Status</dt>
        <dd><strong>{{ employee.is_active ? 'Active' : 'Inactive' }}</strong></dd>
      </div>
      <div class="detail-card">
        <dt class="detail-label">Created</dt>
        <dd><strong>{{ formatDateTime(employee.created_at) }}</strong></dd>
      </div>
      <div class="detail-card">
        <dt class="detail-label">Updated</dt>
        <dd><strong>{{ formatDateTime(employee.updated_at) }}</strong></dd>
      </div>
    </dl>
  </section>
</template>
