import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import EmployeeForm from './EmployeeForm.vue'

function createFormModel() {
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

function createWrapper(overrides = {}) {
  const model = overrides.modelValue || createFormModel()

  return mount(EmployeeForm, {
    props: {
      modelValue: model,
      title: 'Create Employee',
      submitLabel: 'Create Employee',
      cancelTo: { name: 'employees' },
      departments: [{ id: 'dept-1', code: 'IT', name: 'Information Technology' }],
      'onUpdate:modelValue': (value) => Object.assign(model, value),
      ...overrides,
    },
    global: {
      stubs: {
        RouterLink: {
          template: '<a><slot /></a>',
        },
      },
    },
  })
}

describe('EmployeeForm', () => {
  it('emits submit after the form is filled', async () => {
    const wrapper = createWrapper({
      modelValue: {
        ...createFormModel(),
        department_id: 'dept-1',
      },
    })
    const inputs = wrapper.findAll('input')

    await inputs[0].setValue('EMP-9001')
    await inputs[1].setValue('Ayu')
    await inputs[2].setValue('Pratama')
    await inputs[3].setValue('ayu@example.com')
    await inputs[4].setValue('08123456789')
    await inputs[5].setValue('Engineer')
    await wrapper.find('form').trigger('submit.prevent')

    expect(wrapper.emitted('submit')).toHaveLength(1)
  })

  it('renders backend field errors', () => {
    const wrapper = createWrapper({
      fieldErrors: {
        email: ['The email field is required.'],
      },
    })

    expect(wrapper.text()).toContain('The email field is required.')
    expect(wrapper.get('input[type="email"]').attributes('aria-invalid')).toBe('true')
  })
})
