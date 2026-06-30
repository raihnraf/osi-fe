<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EmployeeForm from '../components/EmployeeForm.vue'
import { useAuth } from '../lib/auth'
import {
  createEmployee,
  createEmptyEmployeeForm,
  employeeToForm,
  fetchEmployee,
  getKnownDepartments,
  hydrateKnownDepartments,
  toEmployeePayload,
  updateEmployee,
} from '../lib/employees'
import { setFlash } from '../lib/flash'
import { useAsync } from '../lib/useAsync'

const route = useRoute()
const router = useRouter()
const { state } = useAuth()

const loadTask = useAsync()
const submitTask = useAsync()

const form = ref(createEmptyEmployeeForm())
const departments = ref([])

const isLoading = loadTask.isLoading
const isSubmitting = submitTask.isLoading
const fieldErrors = submitTask.fieldErrors
const generalError = computed(() => loadTask.error.value || submitTask.error.value)

const employeeId = computed(() => String(route.params.id || ''))
const isEditMode = computed(() => employeeId.value !== '')
const formTitle = computed(() => (isEditMode.value ? 'Edit Employee' : 'Create Employee'))
const formDescription = computed(() =>
  isEditMode.value
    ? 'Update the existing employee record using the real backend validation rules.'
    : 'Create a new employee record using the live Laravel API.',
)
const submitLabel = computed(() => (isEditMode.value ? 'Save Changes' : 'Create Employee'))
const cancelTo = computed(() => (isEditMode.value ? { name: 'employee-detail', params: { id: employeeId.value } } : { name: 'employees' }))

watch(employeeId, () => {
  loadFormContext()
}, { immediate: true })

async function loadFormContext() {
  form.value = createEmptyEmployeeForm()

  try {
    const hydratedDepartments = await loadTask.execute(async () => {
      const depts = await hydrateKnownDepartments(state.token)
      if (isEditMode.value) {
        const employee = await fetchEmployee(state.token, employeeId.value)
        form.value = employeeToForm(employee)
      }
      return depts
    })

    if (hydratedDepartments) {
      departments.value = getKnownDepartments()
    }
  } catch {
    // Errors are set in loadTask.error (mapped to generalError)
  }
}

function validateForm() {
  const errors = {}

  if (!form.value.employee_code?.trim()) {
    errors.employee_code = ['Employee code is required.']
  }

  if (!form.value.first_name?.trim()) {
    errors.first_name = ['First name is required.']
  }

  if (!form.value.last_name?.trim()) {
    errors.last_name = ['Last name is required.']
  }

  const email = form.value.email?.trim()
  if (!email) {
    errors.email = ['Email address is required.']
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = ['Email format is invalid.']
  }

  if (!form.value.phone?.trim()) {
    errors.phone = ['Phone number is required.']
  }

  if (!form.value.department_id) {
    errors.department_id = ['Department selection is required.']
  }

  if (!form.value.position?.trim()) {
    errors.position = ['Position is required.']
  }

  return errors
}

async function handleSubmit() {
  const errors = validateForm()
  if (Object.keys(errors).length > 0) {
    submitTask.fieldErrors.value = errors
    submitTask.error.value = 'Please correct the validation errors.'
    return
  }

  try {
    const payload = toEmployeePayload(form.value)
    const employee = await submitTask.execute(() =>
      isEditMode.value
        ? updateEmployee(state.token, employeeId.value, payload)
        : createEmployee(state.token, payload)
    )

    if (employee) {
      setFlash(isEditMode.value ? 'Employee updated successfully.' : 'Employee created successfully.')
      router.push({
        name: 'employee-detail',
        params: { id: employee.id },
      })
    }
  } catch {
    // Errors are set in submitTask (mapped to generalError / fieldErrors)
  }
}
</script>

<template>
  <section v-if="isLoading" class="panel" aria-busy="true" aria-labelledby="employee-form-loading-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Employee Form</p>
        <h2 id="employee-form-loading-title">Loading employee form</h2>
      </div>
    </div>

    <div class="form-grid" role="status" aria-live="polite">
      <span class="sr-only">Loading employee form.</span>
      <div v-for="index in 6" :key="index" class="field">
        <span class="skeleton-block skeleton-block--label"></span>
        <span class="skeleton-block skeleton-block--input"></span>
      </div>
      <div class="field field--full">
        <span class="skeleton-block skeleton-block--label"></span>
        <span class="skeleton-block skeleton-block--input"></span>
      </div>
    </div>
  </section>

  <EmployeeForm
    v-else
    v-model="form"
    :title="formTitle"
    :description="formDescription"
    :submit-label="submitLabel"
    :cancel-to="cancelTo"
    :field-errors="fieldErrors"
    :departments="departments"
    :is-submitting="isSubmitting"
    :general-error="generalError"
    @submit="handleSubmit"
  />
</template>
