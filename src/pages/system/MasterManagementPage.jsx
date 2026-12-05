import { ArrowRight, BarChart3, Box, Mail, UsersRound } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { ROUTES } from '../../config/routes'
import { useAuth } from '../../hooks/useAuth'
import ProfileDropdown from '../../layouts/AppLayout/ProfileDropdown'
import ThemeToggle from '../../layouts/AppLayout/ThemeToggle'

const modules = [
  { title: 'Master', category: 'Core Catalog', description: 'Manage your master operations.', badge: 'Master tools', icon: Box, tone: 'gold', destinations: [[ROUTES.users, 'users', 'viewUsers'], [ROUTES.sequences, 'sequences', 'viewSequences'], [ROUTES.leads, 'leads', 'viewLeads'], [ROUTES.interestedLeads, 'interestedLeads', 'viewInterestedLeads'], [ROUTES.tracking, 'trackingReport', 'viewTrackingReport'], [ROUTES.masterLeadForm, 'leads', 'viewLeads']] },
  { title: 'Lead', category: 'Sales Pipeline', description: 'Manage leads, interested customers and relationship tracking.', badge: 'Lead management', icon: UsersRound, tone: 'rose', destinations: [[ROUTES.crmDashboard, 'leads', 'viewLeads'], [ROUTES.masterLeads, 'leads', 'viewLeads'], [ROUTES.leads, 'leads', 'viewLeads'], [ROUTES.masterInterestedLeads, 'interestedLeads', 'viewInterestedLeads']] },
  { title: 'Email Automation', category: 'Campaigns', description: 'Manage email sequences and monitor delivery and engagement.', badge: 'Email campaigns', icon: Mail, tone: 'blue', destinations: [[ROUTES.dashboard, 'dashboard', 'viewDashboard'], [ROUTES.masterSequences, 'sequences', 'viewSequences'], [ROUTES.masterTracking, 'trackingReport', 'viewTrackingReport']] },
]

const tones = {
  gold: { icon: 'bg-[linear-gradient(135deg,#fffbeb,#fef3c7)] text-[#d97706] border-[rgba(217,119,6,0.25)] shadow-[0_4px_12px_rgba(217,119,6,0.12)]', card: 'hover:border-[#fcd34d] hover:shadow-[0_18px_36px_-4px_rgba(217,119,6,0.14)]', arrow: 'group-hover:bg-[#d97706] group-hover:border-[#d97706]' },
  rose: { icon: 'bg-[linear-gradient(135deg,#fff1f2,#ffe4e6)] text-[#e11d48] border-[rgba(225,29,72,0.2)] shadow-[0_4px_12px_rgba(225,29,72,0.12)]', card: 'hover:border-[#fda4af] hover:shadow-[0_18px_36px_-4px_rgba(225,29,72,0.14)]', arrow: 'group-hover:bg-[#e11d48] group-hover:border-[#e11d48]' },
  blue: { icon: 'bg-[linear-gradient(135deg,#eff6ff,#dbeafe)] text-[#2563eb] border-[rgba(37,99,235,0.2)] shadow-[0_4px_12px_rgba(37,99,235,0.12)]', card: 'hover:border-[#93c5fd] hover:shadow-[0_18px_36px_-4px_rgba(37,99,235,0.14)]', arrow: 'group-hover:bg-[#2563eb] group-hover:border-[#2563eb]' },
}

export default function MasterManagementPage() {
  const { user, isLoading, logout } = useAuth()
  const navigate = useNavigate()
  const [theme, setTheme] = useState(() => localStorage.getItem('crm-shell-theme') || 'light')
  if (isLoading) return <div className="app-loading">Loading your workspace…</div>
  if (!user) return <Navigate to={ROUTES.login} replace />
  const toggleTheme = () => setTheme(previous => {
    const next = previous === 'dark' ? 'light' : 'dark'
    try { localStorage.setItem('crm-shell-theme', next) } catch { /* Storage is optional. */ }
    return next
  })
  return <div className={`app-shell hub-shell ${theme === 'dark' ? 'dark-theme' : ''}`}>
    <main className="min-h-screen w-full relative overflow-x-hidden pb-[60px] font-sans text-[#0f172a] bg-[#f8fafc] dark:bg-[#080e18] dark:text-[#f8fafc]">
      <div aria-hidden="true" className="absolute pointer-events-none z-0 rounded-full blur-[80px] opacity-60 w-[450px] h-[450px] -top-[120px] -right-[80px] bg-[radial-gradient(circle,rgba(199,222,255,0.55),rgba(224,237,255,0.15))] dark:bg-[radial-gradient(circle,rgba(37,99,235,0.25),transparent)]" />
      <div aria-hidden="true" className="absolute pointer-events-none z-0 rounded-full blur-[80px] opacity-60 w-[400px] h-[400px] bottom-[5%] -left-[100px] bg-[radial-gradient(circle,rgba(254,240,199,0.45),rgba(254,243,199,0.1))] dark:bg-[radial-gradient(circle,rgba(217,119,6,0.2),transparent)]" />
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none z-0 bg-[size:32px_32px] bg-[linear-gradient(to_right,rgba(226,232,240,0.4)_1px,transparent_1px),linear-gradient(to_bottom,rgba(226,232,240,0.4)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,rgba(0,0,0,0.6)_0,transparent_80%)]" />
      <header className="sticky top-0 z-[100] flex items-center justify-between h-[76px] max-[640px]:h-[70px] px-12 max-[960px]:px-6 max-[640px]:px-4 bg-white/88 dark:bg-[#0b1322]/88 backdrop-blur-[16px] border-b border-[#e2e8f0]/85 dark:border-white/8 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.04)]">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-[46px] h-[46px] shrink-0 grid place-items-center rounded-[12px] text-[#b45309] bg-[linear-gradient(135deg,#fffbeb_0,#fef3c7_50%,#fde68a_100%)] border border-[#f59e0b]/25 shadow-[0_6px_16px_-3px_rgba(217,119,6,0.2)]"><BarChart3 size={22} strokeWidth={2.4} /></div>
          <div className="min-w-0"><div className="flex items-center gap-2.5"><h1 className="m-0 text-[22px] max-[960px]:text-[19px] max-[640px]:text-[17px] font-extrabold text-[#0f172a] dark:text-[#f8fafc] tracking-[-0.4px] leading-[1.2]">Master Management</h1><span className="inline-flex items-center gap-1.5 px-[9px] py-[3px] rounded-full bg-[#ecfdf5] dark:bg-[rgba(16,185,129,0.12)] border border-[rgba(16,185,129,0.2)] text-[#047857] dark:text-[#34d399] text-[11.5px] font-[650] max-[640px]:hidden"><span className="w-[6.5px] h-[6.5px] rounded-full bg-[#10b981] animate-pulse" />Live Ecosystem</span></div><p className="m-0 mt-[3px] text-[13.5px] text-[#64748b] dark:text-[#94a3b8] max-[640px]:hidden">Enterprise Suite &amp; Centralized Master Operations</p></div>
        </div>
        <div className="flex items-center gap-3"><ThemeToggle theme={theme} onToggle={toggleTheme} /><ProfileDropdown onNavigate={navigate} onLogout={async () => { await logout(); navigate(ROUTES.login) }} /></div>
      </header>
      <section className="flex justify-center px-10 pt-[30px] pb-10 max-[960px]:px-5 max-[960px]:pt-6 relative z-[1]">
        <div className="w-full max-w-[1000px] grid grid-cols-3 max-[960px]:grid-cols-2 max-[640px]:grid-cols-1 gap-[18px] max-[960px]:gap-3.5">
          {modules.map(({ title, category, description, badge, icon: Icon, tone, destinations }) => {
            const destination = destinations.find(([, app, access]) => !app || (user.appRights?.[app] === true && user.accessRights?.[access] === true))
            const style = tones[tone]
            return <button type="button" key={title} disabled={!destination} onClick={() => navigate(destination[0])} aria-label={`${title}: ${category}`} className={`group relative flex flex-col justify-between min-h-[205px] p-[22px_22px_18px] rounded-[18px] border border-[#e2e8f0] dark:border-white/8 bg-white dark:bg-[#0f172a]/70 shadow-[0_4px_16px_-2px_rgba(15,23,42,0.04),0_1px_3px_rgba(15,23,42,0.02)] dark:shadow-[0_4px_20px_-2px_rgba(0,0,0,0.25)] text-left font-inherit cursor-pointer overflow-hidden transition-[transform,box-shadow,border-color,background-color] duration-[240ms] [transition-timing-function:cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[5px] dark:hover:bg-[#141f38]/85 active:-translate-y-[2px] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 ${style.card}`}>
              <div className="flex items-center justify-between w-full"><span className={`w-[50px] h-[50px] grid place-items-center rounded-[14px] border transition-transform duration-[240ms] group-hover:scale-[1.06] ${style.icon}`}><Icon size={26} strokeWidth={2.3} /></span><span className="text-[10.5px] font-[750] tracking-[0.6px] uppercase px-[9px] py-1 rounded-full bg-[#f1f5f9] dark:bg-white/[0.06] text-[#475569] dark:text-[#cbd5e1] border border-[#e2e8f0] dark:border-white/[0.08]">{category}</span></div>
              <div className="my-4 mb-3.5 flex flex-col gap-1.5"><h2 className="m-0 text-[19px] font-extrabold text-[#0f172a] dark:text-[#f8fafc] tracking-[-0.3px] leading-[1.25]">{title}</h2><p className="m-0 text-[13px] leading-[1.48] text-[#64748b] dark:text-[#94a3b8] line-clamp-2">{description}</p></div>
              <div className="flex items-center justify-between w-full pt-3 border-t border-[#f1f5f9] dark:border-white/[0.06]"><span className="text-[12px] font-[650] text-[#475569] dark:text-[#94a3b8] px-2 py-[3px] rounded-[6px] bg-[#f8fafc] dark:bg-white/[0.05] border border-[#e2e8f0] dark:border-white/[0.08]">{destination ? badge : 'No access'}</span><span className={`w-[36px] h-[36px] grid place-items-center rounded-full bg-[#f8fafc] dark:bg-white/[0.06] text-[#475569] dark:text-[#cbd5e1] border border-[#e2e8f0] dark:border-white/10 transition-all duration-[240ms] group-hover:translate-x-[3px] group-hover:text-white ${style.arrow}`}><ArrowRight size={18} strokeWidth={2.4} /></span></div>
            </button>
          })}
        </div>
      </section>
    </main>
  </div>
}
