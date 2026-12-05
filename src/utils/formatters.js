export const formatNumber = (value) => new Intl.NumberFormat('en-IN').format(value ?? 0)
export const formatDate = (value) => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value))
