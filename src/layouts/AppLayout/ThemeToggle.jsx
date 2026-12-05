import { Moon, Sun } from 'lucide-react'

export default function ThemeToggle({ theme, onToggle }) {
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      className="w-[42px] h-[42px] grid place-items-center rounded-[10px] border border-[#dce6f2] dark:border-[#2c4c6c] text-[#173964] dark:text-[#ffe08d] bg-[#f8fbff] dark:bg-[#142d44] cursor-pointer transition-all duration-200 hover:border-[#afc5e4] dark:hover:border-[#4978a6] hover:text-[#0e62d9] dark:hover:text-[#ffe08d] hover:bg-[#eef5ff] dark:hover:bg-[#1a3a56] hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      aria-pressed={isDark}
      onClick={onToggle}
    >
      {isDark ? <Sun size={19} /> : <Moon size={18} />}
    </button>
  )
}
