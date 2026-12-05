export const STANDARD_STATUSES = [
  { value: 'New', tone: 'green', label: 'New' },
  { value: 'In Progress', tone: 'orange', label: 'In Progress' },
  { value: 'Contacted', tone: 'blue', label: 'Contacted' },
  { value: 'Follow Up', tone: 'orange', label: 'Follow Up' },
  { value: 'Converted', tone: 'green', label: 'Converted' },
  { value: 'Not Interested', tone: 'pink', label: 'Not Interested' },
  { value: 'Lost', tone: 'gray', label: 'Lost' },
]

export function getStatusTone(value) {
  if (!value) return 'gray'
  const v = String(value).toLowerCase()
  if (/new|converted/i.test(v)) return 'green'
  if (/progress|follow/i.test(v)) return 'orange'
  if (/not interest|instagram/i.test(v)) return 'pink'
  if (/referral/i.test(v)) return 'orange'
  if (/website/i.test(v)) return 'purple'
  if (/facebook|linkedin|contacted/i.test(v)) return 'blue'
  return 'gray'
}

