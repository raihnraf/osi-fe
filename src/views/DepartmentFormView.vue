<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { useAuth } from '../lib/auth'
import { createDepartment, fetchDepartment, updateDepartment } from '../lib/employees'
import { setFlash } from '../lib/flash'
import { useAsync } from '../lib/useAsync'

const route = useRoute()
const router = useRouter()
const { state } = useAuth()

const loadTask = useAsync()
const submitTask = useAsync()

const form = ref({
  code: '',
  name: '',
})

const isLoading = loadTask.isLoading
const isSubmitting = submitTask.isLoading
const fieldErrors = submitTask.fieldErrors
const generalError = computed(() => loadTask.error.value || submitTask.error.value)

const departmentId = computed(() => String(route.params.id || ''))
const isEditMode = computed(() => departmentId.value !== '')
const formTitle = computed(() => (isEditMode.value ? 'Edit Department' : 'Create Department'))
const formDescription = computed(() =>
  isEditMode.value
    ? 'Update the existing department record details.'
    : 'Create a new department to group employees.'
)
const submitLabel = computed(() => (isEditMode.value ? 'Save Changes' : 'Create Department'))

watch(departmentId, async () => {
  if (isEditMode.value) {
    await loadDepartment()
    return
  }

  form.value = {
    code: '',
    name: '',
  }
}, { immediate: true })

async function loadDepartment() {
  try {
    const data = await loadTask.execute(() => fetchDepartment(state.token, departmentId.value))
    if (data) {
      form.value = {
        code: data.code || '',
        name: data.name || '',
      }
    }
  } catch {
    // Handled by loadTask.error (mapped to generalError)
  }
}

function validateForm() {
  const errors = {}

  if (!form.value.code?.trim()) {
    errors.code = ['Department code is required.']
  }

  if (!form.value.name?.trim()) {
    errors.name = ['Department name is required.']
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
    const payload = {
      code: form.value.code.trim(),
      name: form.value.name.trim(),
    }

    await submitTask.execute(() =>
      isEditMode.value
        ? updateDepartment(state.token, departmentId.value, payload)
        : createDepartment(state.token, payload)
    )

    setFlash(isEditMode.value ? 'Department updated successfully.' : 'Department created successfully.')
    router.push({ name: 'departments' })
  } catch {
    // Handled by submitTask (mapped to generalError / fieldErrors)
  }
}

function firstError(field) {
  const message = fieldErrors.value[field]
  return Array.isArray(message) ? message[0] : ''
}
</script>

<template>
  <section v-if="isLoading" class="panel" aria-busy="true" aria-labelledby="dept-loading-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Department Form</p>
        <h2 id="dept-loading-title">Loading department form</h2>
      </div>
    </div>
    <div class="form-grid" role="status" aria-live="polite">
      <div v-for="index in 2" :key="index" class="field">
        <span class="skeleton-block skeleton-block--label"></span>
        <span class="skeleton-block skeleton-block--input"></span>
      </div>
    </div>
  </section>

  <section v-else class="panel form-panel" aria-labelledby="department-form-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Department Form</p>
        <h2 id="department-form-title">{{ formTitle }}</h2>
        <p v-if="formDescription" class="section-copy">{{ formDescription }}</p>
      </div>
    </div>

    <form class="form-grid" @submit.prevent="handleSubmit">
      <label class="field">
        <span>Department Code</span>
        <input
          v-model="form.code"
          type="text"
          required
          placeholder="e.g. IT, HRD, FIN"
          :aria-invalid="Boolean(firstError('code')) ? 'true' : 'false'"
        />
        <small v-if="firstError('code')" class="field-error">{{ firstError('code') }}</small>
      </label>

      <label class="field">
        <span>Department Name</span>
        <input
          v-model="form.name"
          type="text"
          required
          placeholder="e.g. Information Technology"
          :aria-invalid="Boolean(firstError('name')) ? 'true' : 'false'"
        />
        <small v-if="firstError('name')" class="field-error">{{ firstError('name') }}</small>
      </label>

      <p v-if="generalError" class="banner banner--error field--full" role="alert">{{ generalError }}</p>

      <div class="form-actions field--full">
        <button class="button button--primary" type="submit" :disabled="isSubmitting">
          {{ isSubmitting ? 'Saving...' : submitLabel }}
        </button>
        <RouterLink class="button button--ghost button-link" :to="{ name: 'departments' }">Cancel</RouterLink>
      </div>
    </form>
  </section>
</template>
