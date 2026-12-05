import { LockKeyhole, Mail, Phone, User, UserRound, ArrowRight, Gem } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authApi } from '../../api/auth.api'
import { ROUTES } from '../../config/routes'
import { validateRegistration } from '../../utils/validators'
import { AUTH_ERROR_CLASS, AUTH_SUBMIT_CLASS, AUTH_SWITCH_CLASS, AuthShell, Field } from './LoginPage'

const SIGNUP_INPUT_CLASS =
  'w-full h-[52px] px-4 text-[#f8f5ed] text-[15px] font-normal placeholder:text-[#7c7258] outline-none border border-[#806114] rounded-[17px] bg-[#09080b] transition-all duration-200 focus:border-[#e3bf51] focus:ring-3 focus:ring-[#d5a72f]/15'

export function SignupPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: '', lastName: '', employerCode: '', phone: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')

    const validation = validateRegistration(form)
    if (validation) return setError(validation.error)

    const payload = {
      ...form,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      employerCode: form.employerCode.trim(),
      phone: form.phone.replace(/\s+/g, ''),
      email: form.email.trim().toLowerCase(),
    }

    setIsSubmitting(true)
    try {
      await authApi.register(payload)
      setNotice('Account created. Please wait for administrator approval before signing in.')
      setTimeout(() => navigate(ROUTES.login, { replace: true }), 2200)
    } catch (requestError) {
      setError(requestError.message || 'Unable to create your account.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell title="CREATE ACCOUNT" subtitle="HIGH CUSTOM">
      <form onSubmit={submit} className="space-y-3" noValidate>
        <div className="grid grid-cols-1 min-[481px]:grid-cols-2 gap-3">
          <Field label="FIRST NAME" icon={<User />}>
            <input className={SIGNUP_INPUT_CLASS} value={form.firstName} onChange={update('firstName')} placeholder="First name" maxLength="50" autoComplete="given-name" />
          </Field>
          <Field label="LAST NAME" icon={<User />}>
            <input className={SIGNUP_INPUT_CLASS} value={form.lastName} onChange={update('lastName')} placeholder="Last name" maxLength="50" autoComplete="family-name" />
          </Field>
        </div>
        <Field label="EMPLOYER CODE" icon={<UserRound />}>
          <input className={SIGNUP_INPUT_CLASS} value={form.employerCode} onChange={update('employerCode')} placeholder="Your employer code" autoComplete="username" />
        </Field>
        <Field label="PHONE NUMBER" icon={<Phone />}>
          <input className={SIGNUP_INPUT_CLASS} value={form.phone} onChange={update('phone')} placeholder="10 digit phone number" inputMode="numeric" autoComplete="tel" />
        </Field>
        <Field label="EMAIL ADDRESS" icon={<Mail />}>
          <input className={SIGNUP_INPUT_CLASS} type="email" value={form.email} onChange={update('email')} placeholder="name@company.com" autoComplete="email" />
        </Field>
        <Field label="PASSWORD" icon={<LockKeyhole />}>
          <input className={SIGNUP_INPUT_CLASS} type="password" value={form.password} onChange={update('password')} placeholder="Min 8 chars, upper/lower/special" autoComplete="new-password" />
        </Field>
        {error && <p className={AUTH_ERROR_CLASS} role="alert">{error}</p>}
        {notice && (
          <p className="mt-3 px-3.5 py-2 rounded-xl border border-[#d8be77]/30 bg-[#d8be77]/10 text-center text-[13px] font-medium text-[#d8be77]">
            {notice}
          </p>
        )}
        <div className="pt-1">
          <button className={AUTH_SUBMIT_CLASS} type="submit" disabled={isSubmitting}>
            <Gem /> {isSubmitting ? 'CREATING…' : 'CREATE ACCOUNT'} <ArrowRight />
          </button>
        </div>
        <p className={AUTH_SWITCH_CLASS}>
          Already have an account? <Link to={ROUTES.login}>Sign in</Link>
        </p>
      </form>
    </AuthShell>
  )
}
