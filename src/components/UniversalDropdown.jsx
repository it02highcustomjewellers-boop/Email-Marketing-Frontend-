import { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Check, Plus } from 'lucide-react'

export default function UniversalDropdown({
  icon: Icon,
  value,
  options = [],
  placeholder = 'Select an option',
  onChange,
  ariaLabel,
  className = '',
  id,
  disabled = false,
  showIcon = true,
  allowAddOption = false,
  onAddOption,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [isAddingOption, setIsAddingOption] = useState(false)
  const [newOptionText, setNewOptionText] = useState('')
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const [menuStyle, setMenuStyle] = useState({})
  const [placement, setPlacement] = useState('bottom')
  const [isDark, setIsDark] = useState(false)
  const [portalTarget, setPortalTarget] = useState(null)

  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const newOptionInputRef = useRef(null)

  const closeDropdown = useCallback(() => {
    setIsOpen(false)
    setIsAddingOption(false)
    setNewOptionText('')
    setHighlightedIndex(-1)
    if (triggerRef.current) {
      triggerRef.current.focus()
    }
  }, [])

  useEffect(() => {
    if (isAddingOption && newOptionInputRef.current) {
      newOptionInputRef.current.focus()
    }
  }, [isAddingOption])

  const handleAddNewOptionSubmit = (e) => {
    e?.preventDefault()
    e?.stopPropagation()
    const trimmed = newOptionText.trim()
    if (!trimmed) return
    onAddOption?.(trimmed)
    onChange?.(trimmed)
    closeDropdown()
  }

  const updatePosition = useCallback(() => {
    const el = triggerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    const menuHeight = 220

    const openUp = spaceBelow < menuHeight && spaceAbove > spaceBelow
    setPlacement(openUp ? 'top' : 'bottom')

    const width = Math.max(rect.width, 140)
    let left = rect.left
    if (left + width > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - 12 - width)
    }

    if (openUp) {
      setMenuStyle({
        position: 'fixed',
        left: `${left}px`,
        width: `${width}px`,
        bottom: `${Math.round(window.innerHeight - rect.top + 6)}px`,
        maxHeight: `${Math.min(280, Math.max(120, spaceAbove - 16))}px`,
        zIndex: 99999,
      })
    } else {
      setMenuStyle({
        position: 'fixed',
        left: `${left}px`,
        width: `${width}px`,
        top: `${Math.round(rect.bottom + 6)}px`,
        maxHeight: `${Math.min(280, Math.max(120, spaceBelow - 16))}px`,
        zIndex: 99999,
      })
    }

    const dark = Boolean(
      el.closest('.dark-theme') ||
      document.body.classList.contains('dark-theme') ||
      document.documentElement.classList.contains('dark-theme') ||
      document.querySelector('.app-shell.dark-theme')
    )
    setIsDark(dark)

    const container =
      el.closest('dialog') ||
      document.querySelector('.app-shell') ||
      document.body
    setPortalTarget(container)
  }, [])

  useLayoutEffect(() => {
    if (isOpen) {
      updatePosition()
    }
  }, [isOpen, updatePosition])

  // Normalize options: allow array of strings or array of objects with value, label, icon
  const normalizedOptions = options.map((opt) => {
    if (typeof opt === 'object' && opt !== null) {
      return {
        value: opt.value,
        label: opt.label ?? opt.value,
        icon: opt.icon ?? null,
      }
    }
    return {
      value: opt,
      label: opt,
      icon: null,
    }
  })

  useEffect(() => {
    if (!isOpen) return

    const handleScrollOrResize = () => {
      updatePosition()
    }

    const handleClickOutside = (event) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(event.target) &&
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        closeDropdown()
      }
    }

    const handleGlobalKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeDropdown()
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        setHighlightedIndex((prev) =>
          prev < normalizedOptions.length - 1 ? prev + 1 : 0
        )
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setHighlightedIndex((prev) =>
          prev > 0 ? prev - 1 : normalizedOptions.length - 1
        )
      } else if (event.key === 'Enter') {
        if (highlightedIndex >= 0 && highlightedIndex < normalizedOptions.length) {
          event.preventDefault()
          selectOption(normalizedOptions[highlightedIndex].value)
        }
      }
    }

    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleGlobalKeyDown)

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleGlobalKeyDown)
    }
  }, [isOpen, closeDropdown, updatePosition, highlightedIndex, normalizedOptions])

  const selectOption = (optValue) => {
    if (disabled) return
    onChange?.(optValue)
    closeDropdown()
  }

  const selectedOption = normalizedOptions.find((opt) => opt.value === value)
  const displayLabel = selectedOption ? selectedOption.label : (value || placeholder)
  const isPlaceholder = !value && !selectedOption
  const DisplayIcon = (showIcon && Icon) || selectedOption?.icon

  const menuContent = isOpen && (
    <div
      ref={menuRef}
      style={menuStyle}
      className={`universal-dropdown-menu fixed z-[99999] box-border min-w-[160px] overflow-y-auto p-1.5 border border-[#dce6f3] dark:border-[#1e293b] rounded-xl bg-white dark:bg-[#0f172a] shadow-[0_16px_38px_-4px_rgba(15,36,74,0.16),0_4px_12px_rgba(15,36,74,0.06)] dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)] [scrollbar-width:thin] ${
        placement === 'top'
          ? 'animate-[universalDropdownPopUp_0.16s_cubic-bezier(0.16,1,0.3,1)]'
          : 'animate-[universalDropdownPopDown_0.16s_cubic-bezier(0.16,1,0.3,1)]'
      } ${isDark ? 'dark-theme' : ''}`}
      role="listbox"
      aria-label={ariaLabel || placeholder}
    >
      {normalizedOptions.map((opt, index) => {
        const isSelected = opt.value === value
        const isHighlighted = highlightedIndex === index
        const ItemIcon = opt.icon

        return (
          <button
            type="button"
            role="option"
            aria-selected={isSelected}
            title={typeof opt.label === 'string' ? opt.label : undefined}
            className={`universal-dropdown-item w-full min-h-[38px] py-2 px-3 gap-2.5 flex items-center border-0 rounded-lg font-inherit text-[13.5px] text-left cursor-pointer box-border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              isSelected
                ? 'selected text-[#1d4ed8] dark:text-[#60a5fa] bg-[#eff6ff] dark:bg-[#1e3a5f] font-semibold'
                : isHighlighted
                ? 'text-[#0f172a] dark:text-white bg-[#f1f5f9] dark:bg-[#1e293b]'
                : 'text-[#1e293b] dark:text-[#cbd5e1] bg-transparent font-medium hover:bg-[#f1f5f9] dark:hover:bg-[#1e293b] hover:text-[#0f172a] dark:hover:text-white'
            }`}
            key={String(opt.value)}
            onClick={() => selectOption(opt.value)}
            onMouseEnter={() => setHighlightedIndex(index)}
          >
            {ItemIcon && (
              <ItemIcon
                className={`universal-dropdown-item-icon shrink-0 ${
                  isSelected ? 'text-[#2563eb] dark:text-[#60a5fa]' : 'text-[#64748b]'
                }`}
                size={15}
              />
            )}
            <span className="universal-dropdown-item-text flex-1 min-w-0 truncate whitespace-nowrap">
              {opt.label}
            </span>
            {isSelected && (
              <Check
                className="universal-dropdown-check ml-auto shrink-0 text-[#2563eb] dark:text-[#60a5fa]"
                size={15}
              />
            )}
          </button>
        )
      })}

      {allowAddOption && (
        <div className="universal-dropdown-add-section mt-1 pt-1 border-t border-[#f1f5f9] dark:border-[#1e293b]">
          {isAddingOption ? (
            <div
              className="universal-dropdown-add-form flex items-center gap-1.5 py-1 px-1.5 bg-[#f8fafc] dark:bg-[#091220] rounded-[6px] border border-[#e2e8f0] dark:border-[#1e293b]"
              onClick={(e) => e.stopPropagation()}
            >
              <input
                ref={newOptionInputRef}
                type="text"
                className="universal-dropdown-add-input flex-1 min-w-0 h-7 px-2 border border-[#cbd5e1] dark:border-[#334155] rounded-[5px] text-[12.5px] text-[#1e293b] dark:text-[#e2e8f0] bg-white dark:bg-[#0f172a] outline-none focus:border-[#2563eb] dark:focus:border-[#3b82f6]"
                placeholder="New option name..."
                value={newOptionText}
                onChange={(e) => setNewOptionText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleAddNewOptionSubmit(e)
                  } else if (e.key === 'Escape') {
                    e.stopPropagation()
                    setIsAddingOption(false)
                    setNewOptionText('')
                  }
                }}
              />
              <button
                type="button"
                className="universal-dropdown-add-submit-btn h-7 px-2.5 border-0 rounded-[5px] bg-[#2563eb] text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors hover:bg-[#1d4ed8] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
                onClick={handleAddNewOptionSubmit}
                title="Add option"
              >
                Add
              </button>
              <button
                type="button"
                className="universal-dropdown-add-cancel-btn w-[26px] h-7 p-0 border-0 bg-transparent text-[#94a3b8] dark:text-[#64748b] text-sm cursor-pointer flex items-center justify-center transition-colors hover:text-[#64748b] dark:hover:text-[#94a3b8] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-400 rounded"
                onClick={() => {
                  setIsAddingOption(false)
                  setNewOptionText('')
                }}
                title="Cancel"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="universal-dropdown-add-btn w-full min-h-[34px] py-1.5 px-2.5 gap-[7px] flex items-center border-0 rounded-[6px] text-[#2563eb] dark:text-[#60a5fa] bg-transparent font-inherit text-[13px] font-semibold cursor-pointer box-border transition-colors hover:bg-[#eff6ff] dark:hover:bg-[#1e293b] hover:text-[#1d4ed8] dark:hover:text-[#93c5fd] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              onClick={(e) => {
                e.stopPropagation()
                setIsAddingOption(true)
              }}
            >
              <Plus size={14} strokeWidth={2.4} />
              <span>Add option</span>
            </button>
          )}
        </div>
      )}
    </div>
  )

  return (
    <div
      className={`universal-dropdown relative w-full box-border ${isOpen ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''} ${className}`}
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        title={typeof displayLabel === 'string' ? displayLabel : undefined}
        className={`universal-dropdown-trigger w-full h-11 min-h-[44px] px-3.5 gap-2.5 flex items-center justify-between border-[1.5px] rounded-[10px] font-inherit text-[13.5px] max-[700px]:text-[13px] font-medium text-left cursor-pointer box-border outline-none transition-[border-color,box-shadow,background-color] duration-[180ms] ease-in-out focus-visible:outline-none focus-visible:border-[#2563eb] dark:focus-visible:border-[#3b82f6] focus-visible:ring-[3.5px] focus-visible:ring-[#2563eb]/15 dark:focus-visible:ring-[#3b82f6]/25 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-[#d1dced] dark:disabled:hover:border-[#334155] disabled:hover:bg-white dark:disabled:hover:bg-[#0b1120] ${
          isOpen
            ? 'open border-[#2563eb] dark:border-[#3b82f6] bg-white dark:bg-[#0b1120] shadow-[0_0_0_3.5px_rgba(37,99,235,0.14)] dark:shadow-[0_0_0_3.5px_rgba(59,130,246,0.25)]'
            : 'border-[#d1dced] dark:border-[#334155] bg-white dark:bg-[#0b1120] text-[#0f244a] dark:text-[#f8fafc] hover:border-[#94a3b8] dark:hover:border-[#475569] hover:bg-[#fafdff] dark:hover:bg-[#0f172a] shadow-[0_1px_2px_rgba(18,48,92,0.02)]'
        } ${isPlaceholder ? 'is-placeholder' : ''}`}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        onClick={() => {
          if (!disabled) {
            if (isOpen) {
              closeDropdown()
            } else {
              setIsOpen(true)
            }
          }
        }}
        onKeyDown={(e) => {
          if (disabled) return
          if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
            if (!isOpen) {
              e.preventDefault()
              setIsOpen(true)
            }
          }
        }}
      >
        {DisplayIcon && (
          <DisplayIcon
            className="universal-dropdown-icon shrink-0 text-[#2563eb] dark:text-[#60a5fa]"
            size={17}
          />
        )}
        <span
          className={`universal-dropdown-label min-w-0 flex-1 truncate whitespace-nowrap ${
            isPlaceholder
              ? 'text-[#94a3b8] font-normal'
              : 'text-inherit font-medium'
          }`}
        >
          {displayLabel}
        </span>
        <ChevronDown
          className={`universal-dropdown-chevron shrink-0 transition-transform duration-[220ms] [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] ${
            isOpen
              ? 'open rotate-180 text-[#2563eb] dark:text-[#60a5fa]'
              : 'text-[#64748b] dark:text-[#94a3b8]'
          }`}
          size={16}
        />
      </button>

      {portalTarget && createPortal(menuContent, portalTarget)}
    </div>
  )
}
