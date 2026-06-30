export function formatDateTime(value) {
  if (!value) {
    return '-'
  }

  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function formatEmployeeName(employee) {
  return employee?.full_name || [employee?.first_name, employee?.last_name].filter(Boolean).join(' ') || '-'
}
