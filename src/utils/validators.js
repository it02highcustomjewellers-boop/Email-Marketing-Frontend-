export const required = (value) => Boolean(String(value ?? '').trim())
// Kept in sync with high_custom_backend/utils/validators.js and the Flutter
// registration form so users receive the same message before an API request.
export function validateFirstName(value) {
  const name = String(value || '').trim()
  if (!name) return 'First name is required'
  if (name.length < 2) return 'First name must be at least 2 characters'
  if (name.length > 50) return 'First name must not exceed 50 characters'
  if (!/^[A-Z][a-zA-Z]*$/.test(name)) return 'First character must be uppercase and only letters are allowed'
  return null
}

export function validateLastName(value) {
  const name = String(value || '').trim()
  if (!name) return 'Last name is required'
  if (name.length < 2) return 'Last name must be at least 2 characters'
  if (name.length > 50) return 'Last name must not exceed 50 characters'
  if (!/^[A-Z][a-zA-Z]*$/.test(name)) return 'First character must be uppercase and only letters are allowed'
  return null
}

export function validateEmployerCode(value) {
  const code = String(value || '').trim()
  if (!code) return 'Employer code is required'
  if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(code)) return 'Must start with a letter and contain only letters and numbers'
  return null
}

export function validateEmail(value) {
  const email = String(value || '').trim()
  if (!email) return 'Email address is required'
  if (!/^[\w.-]+@([\w-]+\.)+[\w-]{2,4}$/.test(email)) return 'Enter a valid email address'
  return null
}

// Lead records use a broader email format than account registration. This is
// intentionally identical to the lead controller's validation rule.
export function validateLeadEmail(value) {
  const email = String(value || '').trim()
  if (!email) return 'Email is required.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address.'
  return null
}

export function validatePublicUrl(value, label = 'URL') {
  const text = String(value || '').trim()
  if (!text) return `${label} is required.`
  try {
    const url = new URL(text)
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('unsupported protocol')
  } catch {
    return `Enter a valid ${label.toLowerCase()} starting with https:// or http://.`
  }
  return null
}

export function validateBusinessType(value) {
  const name = String(value || '').trim()
  if (!name) return 'Business type is required.'
  if (name.length < 2 || name.length > 100) return 'Business type must contain between 2 and 100 characters.'
  return null
}

export function validatePhone(value) {
  const phone = String(value || '').replace(/\s+/g, '')
  if (!phone) return 'Phone number is required'
  if (!/^[0-9]{10}$/.test(phone)) return 'Enter a valid 10 digit phone number'
  return null
}

export function validatePassword(value) {
  if (!value) return 'Password is required'
  if (!/^(?=.*[A-Z])(?=.*[a-z])(?=.*[!@#$%^&*]).{8,}$/.test(value)) {
    return 'Min 8 chars, 1 uppercase, 1 lowercase & 1 special character'
  }
  return null
}

export function validateRegistration(form) {
  const fields = [
    ['firstName', validateFirstName],
    ['lastName', validateLastName],
    ['employerCode', validateEmployerCode],
    ['email', validateEmail],
    ['phone', validatePhone],
    ['password', validatePassword],
  ]

  for (const [field, validator] of fields) {
    const error = validator(form[field])
    if (error) return { field, error }
  }
  return null
}
