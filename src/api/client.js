const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api'

export async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData
  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    headers: { ...(!isFormData && { 'Content-Type': 'application/json' }), ...options.headers },
    ...options,
  })
  if (!response.ok) {
    const message = (await response.json().catch(() => ({}))).message ?? 'Request failed'
    window.dispatchEvent(new CustomEvent('high-custom:api-error', { detail: { message } }))
    throw new Error(message)
  }
  return response.status === 204 ? null : response.json()
}
