import { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Check, Loader2 } from 'lucide-react'
import { STANDARD_STATUSES, getStatusTone } from './lead-status-utils'

const STATUS_TONE_BADGE_CLASSES = {
  green: 'bg-[#e3faed] dark:bg-[#064e3b]/30 border-[#a7f3d0] dark:border-[#059669]/40 text-[#00a357] dark:text-[#34d399]',
  purple: 'bg-[#f3ecff] dark:bg-[#581c87]/30 border-[#ddd6fe] dark:border-[#7e22ce]/40 text-[#9360df] dark:text-[#c084fc]',
  orange: 'bg-[#fff1e3] dark:bg-[#7c2d12]/30 border-[#fed7aa] dark:border-[#c2410c]/40 text-[#ea580c] dark:text-[#fb923c]',
  blue: 'bg-[#e4f1ff] dark:bg-[#1e3a8a]/30 border-[#bfdbfe] dark:border-[#2563eb]/40 text-[#0d75fb] dark:text-[#60a5fa]',
  pink: 'bg-[#ffe8ef] dark:bg-[#881337]/30 border-[#fecdd3] dark:border-[#e11d48]/40 text-[#f25e83] dark:text-[#f43f5e]',
  gray: 'bg-[#edf1f7] dark:bg-[#334155]/30 border-[#cbd5e1] dark:border-[#475569]/40 text-[#64748b] dark:text-[#94a3b8]',
}

const STATUS_TONE_DOT_CLASSES = {
  green: 'bg-[#10b981]',
  orange: 'bg-[#f59e0b]',
  blue: 'bg-[#3b82f6]',
  pink: 'bg-[#f43f5e]',
  purple: 'bg-[#a855f7]',
  gray: 'bg-[#94a3b8]',
}

export default function LeadStatusSelector({ status = 'New', _lead, onStatusChange, isUpdating = false }) {
  const [isOpen, setIsOpen] = useState(false)
  const [menuStyle, setMenuStyle] = useState({})
  const [placement, setPlacement] = useState('bottom')

  const triggerRef = useRef(null)
  const menuRef = useRef(null)

  const currentStatus = status || 'New'
  const currentTone = getStatusTone(currentStatus)

  // Ensure current status is listed even if it's a custom value
  const allStatuses = [...STANDARD_STATUSES]
  if (!allStatuses.some((item) => item.value.toLowerCase() === currentStatus.toLowerCase())) {
    allStatuses.unshift({
      value: currentStatus,
      tone: currentTone,
      label: currentStatus,
    })
  }

  const updatePosition = () => {
    if (!triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const menuHeight = 260
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top

    const openUp = spaceBelow < menuHeight && spaceAbove > spaceBelow
    setPlacement(openUp ? 'top' : 'bottom')

    const menuWidth = 175
    let left = rect.left + rect.width / 2 - menuWidth / 2
    if (left + menuWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - 12 - menuWidth)
    }
    if (left < 12) left = 12

    if (openUp) {
      setMenuStyle({
        position: 'fixed',
        left: `${left}px`,
        width: `${menuWidth}px`,
        bottom: `${Math.round(window.innerHeight - rect.top + 6)}px`,
        maxHeight: `${Math.min(320, Math.max(120, spaceAbove - 16))}px`,
        zIndex: 99999,
      })
    } else {
      setMenuStyle({
        position: 'fixed',
        left: `${left}px`,
        width: `${menuWidth}px`,
        top: `${Math.round(rect.bottom + 6)}px`,
        maxHeight: `${Math.min(320, Math.max(120, spaceBelow - 16))}px`,
        zIndex: 99999,
      })
    }
  }

  useLayoutEffect(() => {
    if (isOpen) {
      updatePosition()
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return

    const handleScrollOrResize = () => updatePosition()
    const handleClickOutside = (event) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(event.target) &&
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)
    document.addEventListener('pointerdown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
      document.removeEventListener('pointerdown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const selectStatus = (newStatus, e) => {
    e?.stopPropagation()
    e?.preventDefault()
    setIsOpen(false)
    if (newStatus !== currentStatus) {
      onStatusChange?.(newStatus)
    }
  }

  const dropdownMenu = isOpen && (
    <div
      ref={menuRef}
      style={menuStyle}
      className={`fixed bg-white dark:bg-[#142a3e] border border-[#dce8f5] dark:border-[#2b4661] rounded-xl shadow-[0_14px_34px_rgba(15,23,42,0.18),0_3px_8px_rgba(15,23,42,0.06)] dark:shadow-[0_16px_36px_rgba(0,0,0,0.4)] p-1.5 overflow-hidden font-sans z-[99999] ${
        placement === 'top'
          ? 'animate-[tlStatusMenuFadeInTop_0.16s_cubic-bezier(0.16,1,0.3,1)]'
          : 'animate-[tlStatusMenuFadeIn_0.16s_cubic-bezier(0.16,1,0.3,1)]'
      }`}
      role="listbox"
      aria-label="Select lead status"
      onPointerDown={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.4px] text-[#94a3b8] dark:text-[#64748b] border-b border-[#f1f5f9] dark:border-[#243c54] mb-1">
        <span>Change Status</span>
      </div>
      <div className="flex flex-col gap-0.5 max-h-[250px] overflow-y-auto">
        {allStatuses.map((opt) => {
          const isSelected = opt.value.toLowerCase() === currentStatus.toLowerCase()
          return (
            <button
              type="button"
              role="option"
              aria-selected={isSelected}
              className={`flex items-center gap-[9px] w-full px-2.5 py-[7px] min-h-[33px] border-0 rounded-[7px] text-[12.5px] text-left cursor-pointer transition-all duration-120 outline-none ${
                isSelected
                  ? 'bg-[#eff6ff] dark:bg-[#1e3a5f] text-[#1d4ed8] dark:text-[#93c5fd] font-semibold'
                  : 'bg-transparent text-[#1e293b] dark:text-[#cbd5e1] font-medium hover:bg-[#f1f5f9] dark:hover:bg-[#1c3952] hover:text-[#0f172a] dark:hover:text-white'
              }`}
              key={opt.value}
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => selectStatus(opt.value, e)}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS_TONE_DOT_CLASSES[opt.tone] || STATUS_TONE_DOT_CLASSES.gray}`} />
              <span className="flex-1">{opt.label}</span>
              {isSelected && <Check className="text-[#2563eb] dark:text-[#60a5fa] shrink-0" size={14} />}
            </button>
          )
        })}
      </div>
    </div>
  )

  return (
    <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button
        ref={triggerRef}
        type="button"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[9px] text-[12px] font-[550] min-h-[29px] border cursor-pointer transition-all duration-150 hover:not-disabled:-translate-y-px hover:not-disabled:shadow-[0_3px_8px_rgba(0,0,0,0.08)] disabled:opacity-60 disabled:cursor-not-allowed ${
          STATUS_TONE_BADGE_CLASSES[currentTone] || STATUS_TONE_BADGE_CLASSES.gray
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        title="Click to edit lead status"
        disabled={isUpdating}
        onClick={(e) => {
          e.stopPropagation()
          setIsOpen((prev) => !prev)
        }}
      >
        <span className={`w-[7px] h-[7px] rounded-full shrink-0 ${STATUS_TONE_DOT_CLASSES[currentTone] || STATUS_TONE_DOT_CLASSES.gray}`} />
        <span>{currentStatus}</span>
        {isUpdating ? (
          <Loader2 className="animate-spin text-current shrink-0" size={12} />
        ) : (
          <ChevronDown className={`text-current opacity-70 transition-transform duration-180 shrink-0 ${isOpen ? 'rotate-180' : ''}`} size={12} />
        )}
      </button>

      {dropdownMenu && createPortal(dropdownMenu, document.body)}
    </div>
  )
}
