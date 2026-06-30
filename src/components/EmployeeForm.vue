<script setup>
import { RouterLink } from 'vue-router'

const form = defineModel({
  type: Object,
  required: true,
})

const props = defineProps({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: '',
  },
  submitLabel: {
    type: String,
    required: true,
  },
  cancelTo: {
    type: Object,
    required: true,
  },
  fieldErrors: {
    type: Object,
    default: () => ({}),
  },
  departments: {
    type: Array,
    default: () => [],
  },
  isSubmitting: {
    type: Boolean,
    default: false,
  },
  generalError: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['submit'])

function firstError(field) {
  const message = props.fieldErrors[field]
  return Array.isArray(message) ? message[0] : ''
}

function fieldId(field) {
  return `employee-form-${field}`
}

function fieldErrorId(field) {
  return `${fieldId(field)}-error`
}

function fieldDescriptionId(field) {
  return `${fieldId(field)}-description`
}

function hasError(field) {
  return Boolean(firstError(field))
}

function fieldDescribedBy(field, options = {}) {
  const ids = []

  if (options.includeDescription) {
    ids.push(fieldDescriptionId(field))
  }

  if (hasError(field)) {
    ids.push(fieldErrorId(field))
  }

  return ids.join(' ') || undefined
}
</script>

<template>
  <section class="panel form-panel" aria-labelledby="employee-form-title">
    <div class="section-heading">
      <div>
        <p class="eyebrow">Employee Form</p>
        <h2 id="employee-form-title">{{ title }}</h2>
        <p v-if="description" class="section-copy">{{ description }}</p>
      </div>
    </div>

    <form class="form-grid" @submit.prevent="emit('submit')">
      <label class="field">
        <span>Employee Code</span>
        <input
          :id="fieldId('employee_code')"
          v-model="form.employee_code"
          type="text"
          required
          :aria-invalid="hasError('employee_code') ? 'true' : 'false'"
          :aria-describedby="fieldDescribedBy('employee_code')"
        />
        <small v-if="firstError('employee_code')" :id="fieldErrorId('employee_code')" class="field-error">{{ firstError('employee_code') }}</small>
      </label>

      <label class="field">
        <span>First Name</span>
        <input
          :id="fieldId('first_name')"
          v-model="form.first_name"
          type="text"
          required
          :aria-invalid="hasError('first_name') ? 'true' : 'false'"
          :aria-describedby="fieldDescribedBy('first_name')"
        />
        <small v-if="firstError('first_name')" :id="fieldErrorId('first_name')" class="field-error">{{ firstError('first_name') }}</small>
      </label>

      <label class="field">
        <span>Last Name</span>
        <input
          :id="fieldId('last_name')"
          v-model="form.last_name"
          type="text"
          required
          :aria-invalid="hasError('last_name') ? 'true' : 'false'"
          :aria-describedby="fieldDescribedBy('last_name')"
        />
        <small v-if="firstError('last_name')" :id="fieldErrorId('last_name')" class="field-error">{{ firstError('last_name') }}</small>
      </label>

      <label class="field">
        <span>Email</span>
        <input
          :id="fieldId('email')"
          v-model="form.email"
          type="email"
          required
          :aria-invalid="hasError('email') ? 'true' : 'false'"
          :aria-describedby="fieldDescribedBy('email')"
        />
        <small v-if="firstError('email')" :id="fieldErrorId('email')" class="field-error">{{ firstError('email') }}</small>
      </label>

      <label class="field">
        <span>Phone</span>
        <input
          :id="fieldId('phone')"
          v-model="form.phone"
          type="text"
          :aria-invalid="hasError('phone') ? 'true' : 'false'"
          :aria-describedby="fieldDescribedBy('phone')"
        />
        <small v-if="firstError('phone')" :id="fieldErrorId('phone')" class="field-error">{{ firstError('phone') }}</small>
      </label>

      <label class="field">
        <span>Position</span>
        <input
          :id="fieldId('position')"
          v-model="form.position"
          type="text"
          required
          :aria-invalid="hasError('position') ? 'true' : 'false'"
          :aria-describedby="fieldDescribedBy('position')"
        />
        <small v-if="firstError('position')" :id="fieldErrorId('position')" class="field-error">{{ firstError('position') }}</small>
      </label>

      <div class="field field--full">
        <span>Department</span>

        <select
          :id="fieldId('department_id')"
          v-model="form.department_id"
          required
          :aria-invalid="hasError('department_id') ? 'true' : 'false'"
          :aria-describedby="fieldDescribedBy('department_id')"
        >
          <option value="">Select a department</option>
          <option v-for="department in departments" :key="department.id" :value="department.id">
            {{ department.name }} ({{ department.code }})
          </option>
        </select>

        <small v-if="firstError('department_id')" :id="fieldErrorId('department_id')" class="field-error">{{ firstError('department_id') }}</small>
      </div>

      <label class="field field--checkbox field--full">
        <input v-model="form.is_active" type="checkbox" />
        <span>Employee is active</span>
      </label>

      <small v-if="firstError('is_active')" :id="fieldErrorId('is_active')" class="field-error field-error--inline">{{ firstError('is_active') }}</small>

      <p v-if="generalError" class="banner banner--error field--full" role="alert">{{ generalError }}</p>

      <div class="form-actions field--full">
        <button class="button button--primary" type="submit" :disabled="isSubmitting">
          {{ isSubmitting ? 'Saving...' : submitLabel }}
        </button>
        <RouterLink class="button button--ghost button-link" :to="cancelTo">Cancel</RouterLink>
      </div>
    </form>
  </section>
</template>
