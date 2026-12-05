import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Mail, Copy, Check, Clock, Send } from 'lucide-react'
import {
  getWhatsAppUrl,
  getLeadContacts,
  getLeadCountryAndTime,
  getEmailAutomationConfig,
  saveEmailAutomationConfig,
  enqueueEmailForAutomation,
} from './quick-contact-utils'

export function CountryFlag({ code = 'US', country = '', className = 'w-4 h-2.5' }) {
  const c = String(code || country || '').toUpperCase()
  if (c.includes('IN') || c.includes('INDIA')) {
    return (
      <svg viewBox="0 0 640 480" className={`inline-block shrink-0 rounded-[1px] shadow-[0_0_1px_rgba(0,0,0,0.4)] ${className}`} aria-label="India Flag">
        <path fill="#128807" d="M0 0h640v480H0z" />
        <path fill="#fff" d="M0 0h640v320H0z" />
        <path fill="#f93" d="M0 0h640v160H0z" />
        <circle cx="320" cy="240" r="45" fill="none" stroke="#000080" strokeWidth="8" />
        <circle cx="320" cy="240" r="14" fill="#000080" />
      </svg>
    )
  }
  if (c.includes('GB') || c.includes('UK') || c.includes('UNITED KINGDOM') || c.includes('ENGLAND') || c.includes('LONDON')) {
    return (
      <svg viewBox="0 0 640 480" className={`inline-block shrink-0 rounded-[1px] shadow-[0_0_1px_rgba(0,0,0,0.4)] ${className}`} aria-label="UK Flag">
        <path fill="#012169" d="M0 0h640v480H0z" />
        <path stroke="#fff" strokeWidth="60" d="m0 0 640 480M640 0 0 480" />
        <path stroke="#c8102e" strokeWidth="40" d="m0 0 640 480M640 0 0 480" />
        <path stroke="#fff" strokeWidth="100" d="M320 0v480M0 240h640" />
        <path stroke="#c8102e" strokeWidth="60" d="M320 0v480M0 240h640" />
      </svg>
    )
  }
  if (c.includes('AE') || c.includes('UAE') || c.includes('DUBAI') || c.includes('EMIRATES')) {
    return (
      <svg viewBox="0 0 640 480" className={`inline-block shrink-0 rounded-[1px] shadow-[0_0_1px_rgba(0,0,0,0.4)] ${className}`} aria-label="UAE Flag">
        <path fill="#000" d="M0 320h640v160H0z" />
        <path fill="#fff" d="M0 160h640v160H0z" />
        <path fill="#00732f" d="M0 0h640v160H0z" />
        <path fill="#f00" d="M0 0h160v480H0z" />
      </svg>
    )
  }
  if (c.includes('CA') || c.includes('CANADA')) {
    return (
      <svg viewBox="0 0 640 480" className={`inline-block shrink-0 rounded-[1px] shadow-[0_0_1px_rgba(0,0,0,0.4)] ${className}`} aria-label="Canada Flag">
        <path fill="#d52b1e" d="M0 0h640v480H0z" />
        <path fill="#fff" d="M160 0h320v480H160z" />
        <path fill="#d52b1e" d="M320 120l22 55 50-25-22 55 60 25-55 25 12 60-70-30v40h-14v-40l-70 30 12-60-55-25 60-25-22-55 50 25z" />
      </svg>
    )
  }
  if (c.includes('AU') || c.includes('AUSTRALIA')) {
    return (
      <svg viewBox="0 0 640 480" className={`inline-block shrink-0 rounded-[1px] shadow-[0_0_1px_rgba(0,0,0,0.4)] ${className}`} aria-label="Australia Flag">
        <path fill="#00008b" d="M0 0h640v480H0z" />
        <path stroke="#fff" strokeWidth="30" d="m0 0 320 240M320 0 0 240" />
        <path stroke="#c8102e" strokeWidth="20" d="m0 0 320 240M320 0 0 240" />
        <path stroke="#fff" strokeWidth="50" d="M160 0v240M0 120h320" />
        <path stroke="#c8102e" strokeWidth="30" d="M160 0v240M0 120h320" />
        <circle cx="480" cy="120" r="14" fill="#fff" />
        <circle cx="530" cy="200" r="14" fill="#fff" />
        <circle cx="450" cy="300" r="14" fill="#fff" />
        <circle cx="510" cy="360" r="14" fill="#fff" />
        <circle cx="160" cy="360" r="24" fill="#fff" />
      </svg>
    )
  }
  // Default: USA Flag
  return (
    <svg viewBox="0 0 640 480" className={`inline-block shrink-0 rounded-[1px] shadow-[0_0_1px_rgba(0,0,0,0.4)] ${className}`} aria-label="USA Flag">
      <path fill="#bd3d44" d="M0 0h640v480H0z" />
      <path stroke="#fff" strokeWidth="37" d="M0 55.5h640M0 129.5h640M0 203.5h640M0 277.5h640M0 351.5h640M0 425.5h640" />
      <path fill="#192f5d" d="M0 0h260v259H0z" />
      <g fill="#fff">
        <circle cx="35" cy="30" r="8" />
        <circle cx="95" cy="30" r="8" />
        <circle cx="155" cy="30" r="8" />
        <circle cx="215" cy="30" r="8" />
        <circle cx="65" cy="65" r="8" />
        <circle cx="125" cy="65" r="8" />
        <circle cx="185" cy="65" r="8" />
        <circle cx="35" cy="100" r="8" />
        <circle cx="95" cy="100" r="8" />
        <circle cx="155" cy="100" r="8" />
        <circle cx="215" cy="100" r="8" />
        <circle cx="65" cy="135" r="8" />
        <circle cx="125" cy="135" r="8" />
        <circle cx="185" cy="135" r="8" />
        <circle cx="35" cy="170" r="8" />
        <circle cx="95" cy="170" r="8" />
        <circle cx="155" cy="170" r="8" />
        <circle cx="215" cy="170" r="8" />
        <circle cx="65" cy="205" r="8" />
        <circle cx="125" cy="205" r="8" />
        <circle cx="185" cy="205" r="8" />
        <circle cx="35" cy="240" r="8" />
        <circle cx="95" cy="240" r="8" />
        <circle cx="155" cy="240" r="8" />
        <circle cx="215" cy="240" r="8" />
      </g>
    </svg>
  )
}

export function ModernPhoneIcon({ size = 16, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`inline-block align-middle shrink-0 ${className}`.trim()}
      aria-hidden="true"
    >
      <path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-2.2 2.2a15.053 15.053 0 0 1-6.59-6.59l2.2-2.21a.96.96 0 0 0 .25-1A11.36 11.36 0 0 1 8.5 3.97c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1 0 9.39 7.61 17 17 17 .55 0 1-.45 1-1v-3.5c0-.55-.45-1-.99-1.09z" />
    </svg>
  )
}

export function ModernCallIcon({ size = 14, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`inline-block align-middle shrink-0 ${className}`.trim()}
      aria-hidden="true"
    >
      <path d="M19.23 15.26l-2.54-.29a1.99 1.99 0 0 0-1.64.57l-1.84 1.84a15.045 15.045 0 0 1-6.59-6.59l1.85-1.85c.43-.43.64-1.03.57-1.64l-.29-2.52a2 2 0 0 0-1.99-1.77H4.03a2 2 0 0 0-2 2.18C2.6 14.07 9.93 21.4 18.82 22a2 2 0 0 0 2.18-2v-2.75a2 2 0 0 0-1.77-1.99z" />
      <path d="M15 3a7 7 0 0 1 7 7h-2a5 5 0 0 0-5-5V3z" opacity="0.9" />
      <path d="M15 7a3 3 0 0 1 3 3h-1.5a1.5 1.5 0 0 0-1.5-1.5V7z" opacity="0.75" />
    </svg>
  )
}

export function WhatsAppIcon({ size = 18, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={`inline-block align-middle shrink-0 ${className}`.trim()}
      aria-hidden="true"
    >
      {/* Official WhatsApp Green Circular Bubble */}
      <path
        fill="#25D366"
        d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2z"
      />
      {/* Official WhatsApp White Phone Handset */}
      <path
        fill="#FFFFFF"
        d="M8.53 7.45c-.2-.45-.42-.46-.61-.47-.16-.01-.35-.01-.54-.01s-.5.07-.76.36c-.26.29-1 1-1 2.44s1.02 2.83 1.16 3.02c.14.2 2 3.14 4.88 4.34.69.29 1.22.46 1.64.59.69.22 1.32.19 1.82.11.56-.08 1.71-.7 1.95-1.38.24-.68.24-1.26.17-1.38-.07-.12-.26-.19-.55-.34s-1.71-.85-1.98-.95c-.26-.1-.45-.15-.65.15-.19.29-.75.95-.92 1.14-.17.19-.34.22-.63.07-.29-.15-1.23-.45-2.34-1.44-.86-.77-1.44-1.72-1.61-2.01-.17-.29-.02-.45.13-.59.13-.13.29-.34.43-.51.14-.17.19-.29.29-.48.1-.19.05-.36-.02-.51-.08-.14-.62-1.57-.88-2.15z"
      />
    </svg>
  )
}

export default function QuickContactCell({ lead }) {
  const { phones, emails } = getLeadContacts(lead)
  const [activeMenu, setActiveMenu] = useState(null) // 'phone' | 'email' | null
  const [copiedId, setCopiedId] = useState(null)
  const [popoverCoords, setPopoverCoords] = useState(null)
  const [clock, setClock] = useState(() => Date.now())
  const [emailSegments, setEmailSegments] = useState({})
  const [savedFeedback, setSavedFeedback] = useState({})
  const [sentFeedback, setSentFeedback] = useState({})

  const phoneBtnRef = useRef(null)
  const emailBtnRef = useRef(null)
  const closeTimerRef = useRef(null)
  const popoverRef = useRef(null)

  const hasPhone = phones.length > 0
  const hasEmail = emails.length > 0

  // Tick clock periodically when email popover is open
  useEffect(() => {
    if (activeMenu !== 'email') return
    const timer = setInterval(() => setClock(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [activeMenu])

  // Initialize email automation segments from storage
  useEffect(() => {
    if (activeMenu === 'email' && emails.length > 0) {
      const currentMap = {}
      emails.forEach((item) => {
        const cfg = getEmailAutomationConfig(item.value)
        currentMap[item.value] = cfg.segment || 'B2B'
      })
      setEmailSegments(currentMap)
    }
  }, [activeMenu, emails])

  const handleCopy = (text, id, e) => {
    e?.stopPropagation()
    e?.preventDefault()
    try {
      navigator.clipboard.writeText(text)
      setCopiedId(id)
      setTimeout(() => setCopiedId(null), 1800)
    } catch {}
  }

  const handleSendAutomation = (email, segment, leadCountryInfo, e) => {
    e?.stopPropagation()
    e?.preventDefault()
    enqueueEmailForAutomation({
      email,
      segment,
      leadId: lead?.leadId || lead?._id || '',
      leadName: lead?.data?.['Full Name'] || lead?.profile?.name || '',
      country: leadCountryInfo.countryName,
      countryCode: leadCountryInfo.countryCode,
      timeZone: leadCountryInfo.timeZone,
      localTime: leadCountryInfo.time,
    })
    setSentFeedback((prev) => ({ ...prev, [email]: true }))
    setTimeout(() => {
      setSentFeedback((prev) => ({ ...prev, [email]: false }))
    }, 2000)
  }

  const handleSegmentChange = (email, segment, leadCountryInfo, e) => {
    e?.stopPropagation()
    e?.preventDefault()
    setEmailSegments((prev) => ({ ...prev, [email]: segment }))
    saveEmailAutomationConfig(email, {
      segment,
      leadId: lead?.leadId || lead?._id || '',
      leadName: lead?.data?.['Full Name'] || lead?.profile?.name || '',
      country: leadCountryInfo.countryName,
      timeZone: leadCountryInfo.timeZone,
    })
    setSavedFeedback((prev) => ({ ...prev, [email]: true }))
    setTimeout(() => {
      setSavedFeedback((prev) => ({ ...prev, [email]: false }))
    }, 1500)
  }

  const openPopover = (type, btnRef) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    if (!btnRef.current) return

    const rect = btnRef.current.getBoundingClientRect()
    const popoverWidth = 308
    const spaceBelow = window.innerHeight - rect.bottom
    const openUp = spaceBelow < 230 && rect.top > spaceBelow

    let left = rect.left + rect.width / 2 - popoverWidth / 2
    if (left < 10) left = 10
    if (left + popoverWidth > window.innerWidth - 10) {
      left = window.innerWidth - 10 - popoverWidth
    }

    setPopoverCoords({
      left,
      top: openUp ? undefined : rect.bottom + 8,
      bottom: openUp ? window.innerHeight - rect.top + 8 : undefined,
      arrowLeft: rect.left + rect.width / 2 - left,
      placement: openUp ? 'top' : 'bottom',
    })
    setActiveMenu(type)
  }

  const scheduleClose = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    closeTimerRef.current = setTimeout(() => {
      setActiveMenu(null)
    }, 180)
  }

  const cancelClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current)
    }
  }, [])

  // Listen to escape key or global pointer down to close
  useEffect(() => {
    if (!activeMenu) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setActiveMenu(null)
    }
    const handlePointerDown = (e) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target) &&
        !phoneBtnRef.current?.contains(e.target) &&
        !emailBtnRef.current?.contains(e.target)
      ) {
        setActiveMenu(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [activeMenu])

  const renderPopover = () => {
    if (!activeMenu || !popoverCoords) return null

    const isPhone = activeMenu === 'phone'
    const title = isPhone ? 'Phone Numbers' : 'Email Addresses'
    const items = isPhone ? phones : emails
    const Icon = isPhone ? ModernPhoneIcon : Mail
    const leadCountryInfo = getLeadCountryAndTime(lead, new Date(clock))

    return createPortal(
      <div
        ref={popoverRef}
        className={`fixed z-[99999] w-[308px] bg-white dark:bg-[#142a3e] border border-[#dbeafe] dark:border-[#2b4661] rounded-xl shadow-[0_12px_32px_rgba(15,23,42,0.16),0_3px_8px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_36px_rgba(0,0,0,0.4)] p-3 font-sans ${
          popoverCoords.placement === 'top'
            ? 'animate-[tlPopoverFadeInTop_0.18s_cubic-bezier(0.16,1,0.3,1)]'
            : 'animate-[tlPopoverFadeIn_0.18s_cubic-bezier(0.16,1,0.3,1)]'
        }`}
        style={{
          left: `${popoverCoords.left}px`,
          top: popoverCoords.top !== undefined ? `${popoverCoords.top}px` : undefined,
          bottom: popoverCoords.bottom !== undefined ? `${popoverCoords.bottom}px` : undefined,
        }}
        onMouseEnter={cancelClose}
        onMouseLeave={scheduleClose}
      >
        <div
          className={`absolute w-2.5 h-2.5 bg-white dark:bg-[#142a3e] border border-[#dbeafe] dark:border-[#2b4661] rotate-45 ${
            popoverCoords.placement === 'top'
              ? '-bottom-[6px] border-t-0 border-l-0'
              : '-top-[6px] border-b-0 border-r-0'
          }`}
          style={{ left: `${popoverCoords.arrowLeft}px` }}
        />
        <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100 dark:border-[#243c54]">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
            <Icon size={14} className="text-blue-600 dark:text-blue-400 shrink-0" />
            <span>{title}</span>
            <span className="text-[10px] px-1.5 py-px rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 font-semibold">{items.length}</span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[120px] truncate font-medium">
            {lead.data?.['Full Name'] || lead.leadId}
          </span>
        </div>

        <div className="flex flex-col gap-2 max-h-[310px] overflow-y-auto pr-0.5">
          {items.map((item) => {
            const isCopied = copiedId === item.id
            const currentSegment = emailSegments[item.value] || 'B2B'
            const isSaved = !!savedFeedback[item.value]
            const isSent = !!sentFeedback[item.value]

            return (
              <div key={item.id} className="p-2.5 bg-slate-50 dark:bg-[#0f2030] border border-slate-200 dark:border-[#223c52] rounded-lg flex flex-col gap-2">
                {/* Header: Type & Email with Clean Ghost Copy Button */}
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                    <span className={`inline-block text-[10px] uppercase tracking-[0.3px] font-semibold ${item.primary ? 'text-sky-600 dark:text-sky-400 font-bold' : 'text-slate-500 dark:text-slate-400'}`}>
                      {item.type}
                    </span>
                    {!isPhone && isSaved && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        <Check size={11} className="stroke-[2.5]" />
                        <span>Saved</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 mt-0.5">
                    <span className="text-[12.5px] font-semibold text-slate-900 dark:text-slate-100 break-all select-all leading-snug pr-1" title={item.value}>
                      {item.value}
                    </span>
                    <button
                      type="button"
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-md shrink-0 cursor-pointer transition-all duration-150 ${
                        isCopied
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-[#1a354f]'
                      }`}
                      title={isCopied ? 'Copied!' : `Copy ${item.value}`}
                      onClick={(e) => handleCopy(item.value, item.id, e)}
                    >
                      {isCopied ? <Check size={13} className="stroke-[2.5]" /> : <Copy size={13} />}
                    </button>
                  </div>
                </div>

                {/* Actions Row */}
                {isPhone ? (
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`tel:${item.digits || item.value}`}
                      className="inline-flex items-center justify-center gap-1 text-[11px] font-medium px-2.5 h-[26px] rounded-md border cursor-pointer no-underline transition-all duration-150 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-[#132b47] dark:to-[#17385c] border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-300 hover:from-blue-100 hover:to-blue-200 hover:border-blue-300 dark:hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-200"
                      title={`Call ${item.value}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ModernCallIcon size={13} />
                      <span>Call</span>
                    </a>
                    {item.digits && (
                      <a
                        href={getWhatsAppUrl(item.digits, lead?.data?.Country || lead?.profile?.country)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold px-2.5 h-[26px] rounded-md border cursor-pointer no-underline transition-all duration-150 bg-emerald-50 dark:bg-[#0e3325] border-emerald-200 dark:border-emerald-600/30 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-[#134633] hover:text-emerald-700 dark:hover:text-emerald-200"
                        title={`Chat on WhatsApp (${item.value})`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <WhatsAppIcon size={13} />
                        <span>Chat</span>
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      {/* Send to Automation Button */}
                      <button
                        type="button"
                        onClick={(e) => handleSendAutomation(item.value, currentSegment, leadCountryInfo, e)}
                        className={`inline-flex items-center justify-center gap-1 text-[11px] font-bold px-2.5 h-[26px] rounded-md border cursor-pointer no-underline transition-all duration-150 ${
                          isSent
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                            : 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600 shadow-[0_1px_3px_rgba(37,99,235,0.25)] hover:shadow-[0_2px_6px_rgba(37,99,235,0.35)]'
                        }`}
                        title="Send email to automation queue"
                      >
                        {isSent ? (
                          <>
                            <Check size={12} className="stroke-[2.5]" />
                            <span>Sent</span>
                          </>
                        ) : (
                          <>
                            <Send size={11.5} className="rotate-[-20deg]" />
                            <span>Send</span>
                          </>
                        )}
                      </button>

                      {/* Gmail Button */}
                      <a
                        href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(item.value)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1 text-[11px] font-semibold px-2.5 h-[26px] rounded-md border border-purple-200 dark:border-purple-600/30 bg-purple-50 dark:bg-[#241b42] text-purple-600 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-[#32255e] cursor-pointer no-underline transition-all duration-150"
                        title={`Open in Gmail`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Mail size={12} />
                        <span>Gmail</span>
                      </a>
                    </div>

                    {/* Segmented B2B / B2C toggle */}
                    <div className="inline-flex items-center p-0.5 rounded-md bg-slate-200/80 dark:bg-[#0c1826] border border-slate-300/80 dark:border-[#1d354d]">
                      <button
                        type="button"
                        onClick={(e) => handleSegmentChange(item.value, 'B2B', leadCountryInfo, e)}
                        className={`px-2.5 py-0.5 text-[10.5px] font-bold rounded cursor-pointer transition-all duration-150 ${
                          currentSegment === 'B2B'
                            ? 'bg-blue-600 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                        title="Classify as B2B (Business-to-Business)"
                      >
                        B2B
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleSegmentChange(item.value, 'B2C', leadCountryInfo, e)}
                        className={`px-2.5 py-0.5 text-[10.5px] font-bold rounded cursor-pointer transition-all duration-150 ${
                          currentSegment === 'B2C'
                            ? 'bg-purple-600 text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                        }`}
                        title="Classify as B2C (Business-to-Consumer)"
                      >
                        B2C
                      </button>
                    </div>
                  </div>
                )}

                {/* Country Flag & Local Time: Clean, perfectly spaced bar */}
                {!isPhone && (
                  <div
                    className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-md bg-white dark:bg-[#0c1826] border border-slate-200/90 dark:border-[#1b344a] text-slate-700 dark:text-slate-300 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                    title={`${leadCountryInfo.countryName} · ${leadCountryInfo.date} (${leadCountryInfo.timeZone})`}
                  >
                    <div className="flex items-center gap-1.5 shrink-0">
                      <CountryFlag
                        code={leadCountryInfo.countryCode}
                        country={leadCountryInfo.countryName}
                        className="w-4 h-2.5 rounded-[1px] shrink-0"
                      />
                      <span className="font-semibold text-slate-800 dark:text-slate-200 shrink-0 whitespace-nowrap text-[11px] select-none">
                        {leadCountryInfo.shortCountry || (leadCountryInfo.countryCode === 'US' ? 'USA' : leadCountryInfo.countryName)}
                      </span>
                      <span className="text-slate-300 dark:text-slate-600 shrink-0 select-none">·</span>
                      <Clock size={11} className="text-blue-500 dark:text-blue-400 shrink-0" />
                      <span className="font-bold text-slate-800 dark:text-slate-100 tabular-nums shrink-0 whitespace-nowrap text-[11px]">
                        {leadCountryInfo.time}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium shrink-0 whitespace-nowrap">
                        {leadCountryInfo.tzAbbr}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full font-semibold text-[9.5px] shrink-0 whitespace-nowrap ml-1.5 ${
                        leadCountryInfo.isBusinessHours
                          ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                          : 'bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          leadCountryInfo.isBusinessHours ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                      />
                      {leadCountryInfo.isBusinessHours ? 'Open' : 'Off-hours'}
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>,
      document.body
    )
  }

  return (
    <div className="inline-flex items-center justify-center gap-2 mx-auto" onClick={(e) => e.stopPropagation()}>
      {/* Phone Icon Button */}
      {hasPhone ? (
        <button
          ref={phoneBtnRef}
          type="button"
          className={`relative inline-flex items-center justify-center w-[34px] h-[34px] min-h-[34px] p-0 rounded-[10px] border border-transparent cursor-pointer transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] no-underline shadow-[0_1px_3px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.8)] bg-gradient-to-br from-[#f0f7ff] to-[#dbeafe] border-blue-500/30 text-blue-700 hover:from-[#dbeafe] hover:to-[#bfdbfe] hover:border-blue-400 hover:text-blue-800 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_4px_14px_rgba(37,99,235,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] dark:from-[#132b47] dark:to-[#17385c] dark:border-blue-400/35 dark:text-blue-300 dark:hover:border-blue-400 dark:hover:shadow-[0_4px_14px_rgba(59,130,246,0.35)] ${
            activeMenu === 'phone'
              ? 'from-[#dbeafe] to-[#bfdbfe] border-blue-400 text-blue-800 -translate-y-0.5 scale-105 shadow-[0_4px_14px_rgba(37,99,235,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] dark:border-blue-400 dark:shadow-[0_4px_14px_rgba(59,130,246,0.35)]'
              : ''
          }`}
          aria-label={`Phone: ${phones[0]?.value}`}
          title={phones.length > 1 ? `${phones.length} phone numbers · Click or hover for details` : `Phone: ${phones[0]?.value} (click to view)`}
          onMouseEnter={() => openPopover('phone', phoneBtnRef)}
          onMouseLeave={scheduleClose}
          onClick={() => openPopover('phone', phoneBtnRef)}
        >
          <ModernPhoneIcon size={16} />
        </button>
      ) : (
        <button
          ref={phoneBtnRef}
          type="button"
          disabled
          className="relative inline-flex items-center justify-center w-[34px] h-[34px] min-h-[34px] p-0 rounded-[10px] border border-slate-200 dark:border-[#1e3347] bg-slate-50 dark:bg-[#111e2e] text-slate-300 dark:text-slate-600 cursor-not-allowed opacity-65 shadow-none"
          aria-label="No phone number"
          title="No phone number available"
        >
          <ModernPhoneIcon size={16} />
        </button>
      )}

      {/* Email Icon Link to Gmail */}
      {hasEmail ? (
        <a
          ref={emailBtnRef}
          href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(emails[0]?.value || '')}`}
          target="_blank"
          rel="noreferrer"
          className={`relative inline-flex items-center justify-center w-[34px] h-[34px] min-h-[34px] p-0 rounded-[10px] border border-transparent cursor-pointer transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] no-underline shadow-[0_1px_3px_rgba(15,23,42,0.05),inset_0_1px_0_rgba(255,255,255,0.8)] bg-gradient-to-br from-[#faf5ff] to-[#f3e8ff] border-purple-600/30 text-purple-700 hover:from-[#f3e8ff] hover:to-[#e9d5ff] hover:border-purple-400 hover:text-purple-900 hover:-translate-y-0.5 hover:scale-105 hover:shadow-[0_4px_14px_rgba(126,34,206,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] dark:from-[#241b42] dark:to-[#32255e] dark:border-purple-400/35 dark:text-purple-300 dark:hover:border-purple-400 dark:hover:shadow-[0_4px_14px_rgba(139,92,246,0.35)] ${
            activeMenu === 'email'
              ? 'from-[#f3e8ff] to-[#e9d5ff] border-purple-400 text-purple-900 -translate-y-0.5 scale-105 shadow-[0_4px_14px_rgba(126,34,206,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] dark:border-purple-400 dark:shadow-[0_4px_14px_rgba(139,92,246,0.35)]'
              : ''
          }`}
          aria-label={`Compose email to ${emails[0]?.value} in Gmail`}
          title={emails.length > 1 ? `${emails.length} email addresses · Click for Gmail, hover for all` : `Email: ${emails[0]?.value} (click to compose in Gmail)`}
          onMouseEnter={() => openPopover('email', emailBtnRef)}
          onMouseLeave={scheduleClose}
          onClick={(e) => e.stopPropagation()}
        >
          <Mail size={15} strokeWidth={2.2} />
        </a>
      ) : (
        <button
          ref={emailBtnRef}
          type="button"
          disabled
          className="relative inline-flex items-center justify-center w-[34px] h-[34px] min-h-[34px] p-0 rounded-[10px] border border-slate-200 dark:border-[#1e3347] bg-slate-50 dark:bg-[#111e2e] text-slate-300 dark:text-slate-600 cursor-not-allowed opacity-65 shadow-none"
          aria-label="No email address"
          title="No email address available"
        >
          <Mail size={15} strokeWidth={2} />
        </button>
      )}

      {renderPopover()}
    </div>
  )
}
