import { describe, expect, it, vi } from 'vitest'
import { useAsync } from './useAsync'

describe('useAsync composable', () => {
  it('manages successful execution states', async () => {
    const fn = vi.fn().mockResolvedValue('success-data')
    const { isLoading, error, execute } = useAsync(fn)

    expect(isLoading.value).toBe(false)
    expect(error.value).toBe('')

    const promise = execute('arg1')
    expect(isLoading.value).toBe(true)

    const result = await promise
    expect(isLoading.value).toBe(false)
    expect(result).toBe('success-data')
    expect(fn).toHaveBeenCalledWith('arg1')
  })

  it('captures errors and field validation errors', async () => {
    const err = new Error('Invalid email')
    err.errors = { email: ['Email already exists'] }
    const fn = vi.fn().mockRejectedValue(err)

    const { isLoading, error, fieldErrors, execute } = useAsync(fn)

    await expect(execute()).rejects.toThrow('Invalid email')

    expect(isLoading.value).toBe(false)
    expect(error.value).toBe('Invalid email')
    expect(fieldErrors.value).toEqual({ email: ['Email already exists'] })
  })

  it('prevents race conditions by ignoring outdated requests', async () => {
    let resolveFirst
    let resolveSecond

    const firstPromise = new Promise((resolve) => {
      resolveFirst = resolve
    })
    const secondPromise = new Promise((resolve) => {
      resolveSecond = resolve
    })

    const fn = vi.fn()
      .mockReturnValueOnce(firstPromise)
      .mockReturnValueOnce(secondPromise)

    const { isLoading, execute } = useAsync(fn)

    const execution1 = execute() // Request ID 1
    const execution2 = execute() // Request ID 2

    expect(isLoading.value).toBe(true)

    // Resolve first request
    resolveFirst('first-value')
    await execution1

    // Should still be loading because request 2 is pending
    expect(isLoading.value).toBe(true)

    // Resolve second request
    resolveSecond('second-value')
    const result2 = await execution2

    expect(isLoading.value).toBe(false)
    expect(result2).toBe('second-value')
  })
})
