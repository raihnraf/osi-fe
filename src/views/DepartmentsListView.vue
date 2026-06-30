<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuth } from '../lib/auth'
import { deleteDepartment, fetchDepartments } from '../lib/employees'
import { setFlash } from '../lib/flash'
import { formatDateTime } from '../lib/formatters'
import { useAsync } from '../lib/useAsync'

const { state } = useAuth()

const loadTask = useAsync()
const deleteTask = useAsync()

const departments = ref([])
const deletingDepartmentId = ref('')

const isLoading = loadTask.isLoading
const errorMessage = computed(() => loadTask.error.value || deleteTask.error.value)

onMounted(async () => {
  await loadDepartments()
})

async function loadDepartments() {
  try {
    const list = await loadTask.execute(() => fetchDepartments(state.token))
    if (list) {
      departments.value = list
    }
  } catch {
    // Handled by loadTask.error (mapped to errorMessage)
  }
}

async function handleDelete(department) {
  if (!window.confirm(`Delete department ${department.name} (${department.code})?`)) {
    return
  }

  deletingDepartmentId.value = department.id

  try {
    await deleteTask.execute(() => deleteDepartment(state.token, department.id))
    departments.value = departments.value.filter((item) => item.id !== department.id)
    setFlash(`Department ${department.name} deleted successfully.`)
  } catch {
    // Handled by deleteTask.error (mapped to errorMessage)
  } finally {
    deletingDepartmentId.value = ''
  }
}
</script>

<template>
  <section class="panel" :aria-busy="isLoading ? 'true' : 'false'" aria-labelledby="departments-list-title">
    <div class="section-heading section-heading--split">
      <div>
        <p class="eyebrow">Directory</p>
        <h2 id="departments-list-title">Department List</h2>
        <p class="section-copy">Manage organization divisions and departments.</p>
      </div>

      <RouterLink :to="{ name: 'department-create' }" class="button button--primary button-link">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="button-icon"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>Add Department
      </RouterLink>
    </div>

    <p v-if="errorMessage" class="banner banner--error banner--section" role="alert">{{ errorMessage }}</p>

    <div v-if="isLoading" class="table-skeleton" role="status" aria-live="polite">
      <span class="sr-only">Loading departments.</span>
      <div v-for="index in 4" :key="index" class="skeleton-row">
        <span class="skeleton-block skeleton-block--wide"></span>
        <span class="skeleton-block"></span>
        <span class="skeleton-block"></span>
      </div>
    </div>

    <div v-else-if="!departments.length" class="empty-card" role="status">
      <h3>No departments found</h3>
      <p class="section-copy">Create the first department record to assign to employees.</p>
      <div class="toolbar__actions">
        <RouterLink :to="{ name: 'department-create' }" class="button button--primary button-link">
          Add Department
        </RouterLink>
      </div>
    </div>

    <div v-else class="table-wrap">
      <table class="employee-table">
        <caption class="sr-only">Department directory list with details and available actions.</caption>
        <thead>
          <tr>
            <th>Code</th>
            <th>Name</th>
            <th>Updated</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="dept in departments" :key="dept.id">
            <td><strong>{{ dept.code }}</strong></td>
            <td>{{ dept.name }}</td>
            <td>{{ formatDateTime(dept.updated_at) }}</td>
            <td>
              <div class="row-actions">
                <RouterLink
                  :to="{ name: 'department-edit', params: { id: dept.id } }"
                  class="text-button"
                  :aria-label="`Edit ${dept.name}`"
                >
                  Edit
                </RouterLink>
                <button
                  class="text-button text-button--danger"
                  type="button"
                  :disabled="deletingDepartmentId === dept.id"
                  :aria-label="`Delete ${dept.name}`"
                  @click="handleDelete(dept)"
                >
                  {{ deletingDepartmentId === dept.id ? 'Deleting...' : 'Delete' }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
