import { expect, test } from '@playwright/test'

const apiBaseUrl = process.env.PLAYWRIGHT_API_BASE_URL || 'http://127.0.0.1:8000'
const adminCredentials = {
  email: process.env.PLAYWRIGHT_ADMIN_EMAIL || 'admin@example.com',
  password: process.env.PLAYWRIGHT_ADMIN_PASSWORD || 'password',
}
const departmentIdOverride = process.env.PLAYWRIGHT_DEPARTMENT_ID || ''

test('filters, updates, and deletes a real backend employee from the browser', async ({ page, playwright }) => {
  const api = await playwright.request.newContext({
    baseURL: apiBaseUrl,
    extraHTTPHeaders: {
      Accept: 'application/json',
    },
  })

  let createdEmployeeId = ''
  let authHeaders = null

  try {
    const loginResponse = await api.post('/api/login', {
      data: adminCredentials,
    })

    expect(loginResponse.ok()).toBeTruthy()

    const loginPayload = await loginResponse.json()
    const token = loginPayload?.data?.token

    expect(token).toBeTruthy()

    authHeaders = {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    }

    const deptsResponse = await api.get('/api/departments', {
      headers: authHeaders,
    })

    expect(deptsResponse.ok()).toBeTruthy()

    const deptsPayload = await deptsResponse.json()
    const departmentId = departmentIdOverride || deptsPayload?.data?.[0]?.id

    expect(departmentId).toBeTruthy()

    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1000)}`
    const employeeCode = `E2E-${uniqueSuffix}`
    const firstName = 'Playwright'
    const lastName = uniqueSuffix
    const email = `playwright.${uniqueSuffix}@example.com`

    const createResponse = await api.post('/api/employees', {
      headers: authHeaders,
      data: {
        employee_code: employeeCode,
        first_name: firstName,
        last_name: lastName,
        email,
        phone: '08000000000',
        department_id: departmentId,
        position: 'QA Engineer',
        is_active: true,
      },
    })

    expect(createResponse.ok()).toBeTruthy()

    const createdEmployee = (await createResponse.json())?.data
    createdEmployeeId = createdEmployee?.id || ''

    expect(createdEmployeeId).toBeTruthy()

    await page.goto('/login')

    await page.getByLabel('Email').fill(adminCredentials.email)
    await page.getByLabel('Password').fill(adminCredentials.password)
    await page.getByRole('button', { name: 'Sign in' }).click()

    await expect(page).toHaveURL(/\/employees/)
    await expect(page.getByRole('heading', { name: 'Employee List' })).toBeVisible()

    await page.getByLabel('Search').fill(employeeCode)
    await page.getByRole('button', { name: 'Apply Filters' }).click()

    await expect(page).toHaveURL(new RegExp(`search=${employeeCode}`))

    const employeeRow = page.locator('tbody tr', { hasText: employeeCode })
    await expect(employeeRow).toContainText(email)

    await page.reload()

    await expect(page.getByLabel('Search')).toHaveValue(employeeCode)
    await expect(page.locator('tbody tr', { hasText: employeeCode })).toContainText(email)

    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export CSV' }).click()
    const download = await downloadPromise

    expect(download.suggestedFilename()).toMatch(/\.csv$/)

    await employeeRow.getByRole('link', { name: new RegExp(`View ${firstName}`) }).click()

    await expect(page.getByRole('heading', { name: `${firstName} ${lastName}` })).toBeVisible()

    await page.getByRole('link', { name: 'Edit' }).click()
    await page.getByLabel('Position').fill('Senior QA Engineer')
    await page.getByRole('button', { name: 'Save Changes' }).click()

    await expect(page.locator('.global-banner')).toContainText('Employee updated successfully.')
    await expect(page.getByText('Senior QA Engineer')).toBeVisible()

    page.once('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'Delete' }).click()

    await expect(page).toHaveURL(/\/employees/)
    await expect(page.locator('.global-banner')).toContainText('deleted successfully')
    createdEmployeeId = ''
  } finally {
    if (createdEmployeeId && authHeaders) {
      await api.delete(`/api/employees/${createdEmployeeId}`, {
        headers: authHeaders,
      })
    }

    await api.dispose()
  }
})
