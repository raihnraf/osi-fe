import { describe, expect, it } from 'vitest'
import { extractDownloadFileName } from './api'

describe('extractDownloadFileName', () => {
  it('returns the csv default when no header exists', () => {
    expect(extractDownloadFileName('')).toBe('employees.csv')
  })

  it('reads a filename from content-disposition', () => {
    expect(extractDownloadFileName('attachment; filename="team.csv"')).toBe('team.csv')
  })
})
