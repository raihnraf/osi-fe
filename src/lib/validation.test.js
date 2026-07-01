import { describe, expect, it } from 'vitest'
import { departmentSchema, employeeSchema, validateSchema } from './validation'

describe('validation schema rules', () => {
  describe('departmentSchema', () => {
    it('returns error map on invalid data', () => {
      const data = { code: '', name: '  ' }
      const errors = validateSchema(departmentSchema, data)
      expect(errors).toBeDefined()
      expect(errors.code).toContain('Department code is required.')
      expect(errors.name).toContain('Department name is required.')
    })

    it('returns null on valid data', () => {
      const data = { code: 'ENG', name: 'Engineering' }
      const errors = validateSchema(departmentSchema, data)
      expect(errors).toBeNull()
    })
  })

  describe('employeeSchema', () => {
    it('validates email format', () => {
      const data = {
        employee_code: 'E001',
        first_name: 'John',
        last_name: 'Doe',
        email: 'invalid-email',
        phone: '12345678',
        department_id: 'dept-1',
        position: 'Software Engineer',
      }
      const errors = validateSchema(employeeSchema, data)
      expect(errors).toBeDefined()
      expect(errors.email).toContain('Email format is invalid.')
    })

    it('requires mandatory fields', () => {
      const data = {
        employee_code: '',
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        department_id: '',
        position: '',
      }
      const errors = validateSchema(employeeSchema, data)
      expect(errors).toBeDefined()
      expect(errors.employee_code).toContain('Employee code is required.')
      expect(errors.first_name).toContain('First name is required.')
      expect(errors.last_name).toContain('Last name is required.')
      expect(errors.email).toContain('Email address is required.')
      expect(errors.phone).toContain('Phone number is required.')
      expect(errors.department_id).toContain('Department selection is required.')
      expect(errors.position).toContain('Position is required.')
    })
  })
})
