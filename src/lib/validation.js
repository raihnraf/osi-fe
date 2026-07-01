import { z } from 'zod'

export const employeeSchema = z.object({
  employee_code: z.string().trim().min(1, 'Employee code is required.'),
  first_name: z.string().trim().min(1, 'First name is required.'),
  last_name: z.string().trim().min(1, 'Last name is required.'),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Email format is invalid.'),
  phone: z.string().trim().min(1, 'Phone number is required.'),
  department_id: z.string().min(1, 'Department selection is required.'),
  position: z.string().trim().min(1, 'Position is required.'),
  is_active: z.boolean().default(true),
})

export const departmentSchema = z.object({
  code: z.string().trim().min(1, 'Department code is required.'),
  name: z.string().trim().min(1, 'Department name is required.'),
})

/**
 * Validates data against a Zod schema and maps errors to match standard backend format: { field: [messages] }
 * @param {z.ZodSchema} schema
 * @param {any} data
 * @returns {Record<string, string[]> | null}
 */
export function validateSchema(schema, data) {
  const result = schema.safeParse(data)
  if (result.success) {
    return null
  }

  const fieldErrors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (!fieldErrors[field]) {
      fieldErrors[field] = []
    }
    fieldErrors[field].push(issue.message)
  }

  return fieldErrors
}
