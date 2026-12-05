import { Eye, EyeOff, Gem, LockKeyhole, Mail, ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { authApi } from '../../api/auth.api'
import { ROUTES } from '../../config/routes'
import { useAuth } from '../../hooks/useAuth'
import { validateEmail, validateEmployerCode } from '../../utils/validators'

const AUTH_INPUT_CLASS =
  'w-full h-[52px] pl-4 pr-[51px] text-[#f8f5ed] text-[15px] font-normal placeholder:text-[#7c7258] outline-none border border-[#806114] rounded-[17px] bg-[#09080b] transition-all duration-200 focus:border-[#e3bf51] focus:ring-3 focus:ring-[#d5a72f]/15 disabled:opacity-60'

export const AUTH_SUBMIT_CLASS =
  'flex items-center justify-center gap-2.5 w-full h-[52px] border-0 rounded-[28px] text-[#16110a] cursor-pointer text-[15px] font-extrabold tracking-[3px] bg-[linear-gradient(105deg,#bd8b1d,#f4dda2)] shadow-[0_8px_24px_rgba(189,139,29,0.28)] transition-all duration-200 hover:brightness-105 hover:shadow-[0_10px_28px_rgba(227,191,81,0.35)] active:scale-[0.99] disabled:cursor-wait disabled:opacity-75 [&_svg]:w-4 [&_svg]:h-4'

export const AUTH_ERROR_CLASS =
  'mt-3 px-3.5 py-2 rounded-xl border border-red-400/25 bg-red-500/10 text-center text-[13px] font-medium text-[#ff9b9b]'

export const AUTH_SWITCH_CLASS =
  'mt-4 text-center text-[#a99e85] text-xs [&_a]:text-[#e3bf51] [&_a]:font-bold [&_a]:hover:underline'

export function LoginPage() {
  const navigate = useNavigate()
  const { user, login } = useAuth()
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (user) return <Navigate to={ROUTES.hub} replace />

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    const identifier = form.identifier.trim()
    if (!identifier || !form.password) {
      setError('Please enter your email or employer code and password.')
      return
    }

    const identifierError = identifier.includes('@')
      ? validateEmail(identifier)
      : validateEmployerCode(identifier)
    if (identifierError) {
      setError(identifierError)
      return
    }

    setIsSubmitting(true)
    try {
      const body = identifier.includes('@')
        ? { email: identifier.toLowerCase(), password: form.password }
        : { employerCode: identifier, password: form.password }
      await authApi.login(body)
      const profile = await authApi.me()
      login(profile.user)
      navigate(ROUTES.hub, { replace: true })
    } catch (requestError) {
      setError(requestError.message || 'Unable to sign in. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell>
      <form onSubmit={submit} className="space-y-4">
        <Field label="EMAIL ADDRESS" icon={<Mail />}>
          <input
            className={AUTH_INPUT_CLASS}
            autoComplete="username"
            value={form.identifier}
            onChange={(event) => setForm({ ...form, identifier: event.target.value })}
            placeholder="Email or Employer Code"
            disabled={isSubmitting}
          />
        </Field>
        <Field label="PASSWORD" icon={<LockKeyhole />}>
          <input
            className={AUTH_INPUT_CLASS}
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
            placeholder="Enter your password"
            disabled={isSubmitting}
          />
          <button
            className="absolute top-0 right-0 grid place-items-center w-[50px] h-[52px] border-0 text-[#aa9251] hover:text-[#e3bf51] bg-transparent cursor-pointer transition-colors [&_svg]:w-[17px] [&_svg]:h-[17px]"
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label="Toggle password visibility"
          >
            {showPassword ? <Eye /> : <EyeOff />}
          </button>
        </Field>
        <a
          className="flex w-fit items-center gap-1.5 ml-auto mt-2 mb-4 text-[#d4ae3c] hover:text-[#f4dda2] text-xs font-bold no-underline transition-colors [&_svg]:w-[13px] [&_svg]:h-[13px]"
          href="mailto:support@highcustomjewellers.com"
        >
          <LockKeyhole /> Forgot Password?
        </a>
        {error && <p className={AUTH_ERROR_CLASS} role="alert">{error}</p>}
        <button className={AUTH_SUBMIT_CLASS} type="submit" disabled={isSubmitting}>
          <Gem /> {isSubmitting ? 'SIGNING IN…' : 'SIGN IN'} <ArrowRight />
        </button>
        <p className={AUTH_SWITCH_CLASS}>
          New here? <Link to={ROUTES.signup}>Create an account</Link>
        </p>
      </form>
    </AuthShell>
  )
}

const HEX_BASE =
  'pointer-events-none absolute -z-10 bg-[#a57813]/[0.13] [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)] after:content-[""] after:absolute after:inset-2 after:bg-[#08070b] after:[clip-path:inherit]'

export function AuthShell({ children, title = 'HIGH CUSTOM', subtitle = 'JEWELLERS' }) {
  return (
    <main className="relative isolate min-h-full grid place-items-center max-[700px]:items-start p-6 max-[480px]:p-4 overflow-auto text-[#f5f0df] font-[Montserrat,Arial,sans-serif] bg-[radial-gradient(ellipse_at_center,#110e17_0,#08070b_44%,#020203_100%)]">
      <div className={`${HEX_BASE} w-[610px] h-[653px] left-[8%] top-[4%] max-[700px]:w-[360px] max-[700px]:h-[310px] max-[700px]:top-[8%] max-[700px]:-left-[175px]`} />
      <div className={`${HEX_BASE} w-[465px] h-[500px] left-[12%] top-[25%] max-[700px]:hidden`} />
      <div className={`${HEX_BASE} w-[610px] h-[653px] right-[8%] top-[4%] max-[700px]:w-[360px] max-[700px]:h-[310px] max-[700px]:top-[8%] max-[700px]:-right-[175px]`} />
      <div className={`${HEX_BASE} w-[465px] h-[500px] right-[12%] top-[25%] max-[700px]:hidden`} />
      <section className="w-[min(480px,100%)] px-8 pt-[38px] pb-[30px] max-[480px]:px-[22px] max-[480px]:pt-[30px] max-[480px]:pb-6 border border-[#c4931a]/65 rounded-[30px] max-[480px]:rounded-[25px] bg-[#0d0a12]/[0.97] shadow-[0_28px_58px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(244,221,162,0.08)]">
        <h1 className="m-0 mb-[7px] text-[#e3bf51] text-center font-[Cinzel,Georgia,serif] text-[clamp(25px,3.2vw,39px)] font-semibold leading-[1.22] tracking-[1.6px]">
          {title}
          <br />
          {subtitle}
        </h1>
        <p className="m-0 mb-[22px] text-[#c89a2f] text-center text-[10px] tracking-[12px] translate-x-1.5">✦ ✦ ✦</p>
        {children}
      </section>
    </main>
  )
}

export function Field({ label, icon, children }) {
  return (
    <label className="block min-w-0">
      <span className="flex items-center gap-[11px] mb-[9px] text-[#d8be77] text-xs font-bold tracking-[1px] [&_svg]:w-3.5 [&_svg]:h-3.5">
        {icon}
        {label}
      </span>
      <div className="relative">{children}</div>
    </label>
  )
}
