import HeaderLeft from "./HeaderLeft";
import { Menu } from "lucide-react";
import ProfileDropdown from "./ProfileDropdown";
import ThemeToggle from "./ThemeToggle";

export default function Header({
  onMenuClick,
  theme,
  onToggleTheme,
  title,
  subtitle,
  onLogout,
  onGoHome,
  onOpenHomeModal,
  onProfileNavigate,
}) {
  return (
    <header className="sticky top-0 z-[100] h-[77px] max-[900px]:h-[76px] px-8 max-[900px]:px-4 flex items-center justify-between bg-white/95 dark:bg-[#0b1b2c]/95 backdrop-blur-md border-b border-[#e8eef7] dark:border-[#203a55] font-sans shadow-[0_2px_14px_rgba(16,43,85,0.04)] dark:shadow-[0_4px_18px_rgba(0,0,0,0.25)]">
      <button
        type="button"
        className="hidden max-[900px]:grid max-[900px]:place-items-center max-[900px]:w-10 max-[900px]:h-10 max-[900px]:shrink-0 max-[900px]:mr-2.5 max-[900px]:rounded-[9px] max-[900px]:border max-[900px]:border-[#e0e8f3] dark:max-[900px]:border-[#203a55] max-[900px]:bg-white dark:max-[900px]:bg-[#10263b] max-[900px]:text-[#122d5c] dark:max-[900px]:text-[#f2f7ff] max-[900px]:cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        aria-label="Open navigation menu"
        onClick={onMenuClick}
      >
        <Menu size={24} />
      </button>

      <HeaderLeft
        title={title}
        subtitle={subtitle}
        onHomeClick={onGoHome || onOpenHomeModal}
      />

      <div className="flex items-center gap-[42px] max-[900px]:gap-2 max-[900px]:ml-3 shrink-0">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        <ProfileDropdown onLogout={onLogout} onNavigate={onProfileNavigate} />
      </div>
    </header>
  );
}
