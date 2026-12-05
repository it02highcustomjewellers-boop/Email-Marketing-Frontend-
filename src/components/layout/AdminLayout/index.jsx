import { useEffect, useMemo, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Sidebar from '../../../layouts/AppLayout/Sidebar'
import Header from '../../../layouts/AppLayout/Header'
import WorkspaceTabBar from '../../../layouts/AppLayout/WorkspaceTabBar'
import ErrorBoundary from '../../ui/ErrorBoundary'
import { navigationGroups } from '../../../config/navigation'
import { ROUTES } from '../../../config/routes'
import { useAuth } from '../../../hooks/useAuth'
import { FileText } from 'lucide-react'

const TABS_STORAGE_KEY = 'high-custom-workspace-tabs'

function readTabs() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(TABS_STORAGE_KEY) || '[]')
    return Array.isArray(saved)
      ? saved.filter(tab => tab && typeof tab.path === 'string' && tab.path.startsWith('/') && typeof tab.title === 'string').map(tab => {
          const path = tab.path.replace(/^\/crm(?=\/|$)/, '/lead').replace(/^\/admin(?=\/|$)/, '/master/email').replace(/^\/dashboard(?=\/|$)/, '/email-marketing')
          return path === tab.path ? tab : { ...tab, path, id: path }
        })
      : []
  } catch {
    return []
  }
}

export function AdminLayout() {
  const { user, isLoading, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('crm-shell-theme') || 'light')
  const [tabs, setTabs] = useState(readTabs)
  const isCrmRoute = pathname === ROUTES.crmDashboard || pathname.startsWith('/lead/')
  const isMasterRoute = pathname.startsWith('/master/email/') || pathname === ROUTES.masterLeadForm || pathname === ROUTES.castingMaster
  const isEmailRoute = pathname === ROUTES.dashboard || pathname.startsWith('/email-marketing/')
  const routeWorkspace = isCrmRoute ? 'crm' : isMasterRoute ? 'master' : isEmailRoute ? 'email' : null
  const [lastWorkspace, setLastWorkspace] = useState(() => {
    try { return sessionStorage.getItem('high-custom-last-workspace') || 'email' } catch { return 'email' }
  })
  useEffect(() => {
    if (!routeWorkspace) return
    setLastWorkspace(routeWorkspace)
    try { sessionStorage.setItem('high-custom-last-workspace', routeWorkspace) } catch { /* Storage may be unavailable. */ }
  }, [routeWorkspace])
  const activeWorkspace = routeWorkspace || lastWorkspace
  const isCrmWorkspace = activeWorkspace === 'crm'
  const isMasterWorkspace = activeWorkspace === 'master'
  const isEmailWorkspace = activeWorkspace === 'email'
  const items = useMemo(() => {
    if (isCrmWorkspace) return (navigationGroups.find(group => group.label === 'CRM')?.items || []).filter(item => !item.right || user?.appRights?.[item.right] === true)
    if (isMasterWorkspace) {
      const admin = navigationGroups.find(group => group.label === 'Admin')
      const children = (admin?.items || []).filter(item => !item.right || user?.appRights?.[item.right] === true)
      const extraction = user?.appRights?.leads === true && user?.accessRights?.viewLeads === true ? [{ label: 'Lead Extraction Master', icon: FileText, to: ROUTES.masterLeadForm }] : []
      return [...(children.length ? [{ ...admin, label: 'Email Master', children }] : []), ...extraction, ...navigationGroups.filter(group => ['Privacy Policy', 'Terms and Conditions'].includes(group.label))]
    }
    return navigationGroups.filter(group => !isEmailWorkspace || !['CRM', 'Admin'].includes(group.label)).map(group => {
    const visible = item => !item.right || user?.appRights?.[item.right] === true
    if (!group.items) return visible(group) ? group : null
    const children = group.items.filter(visible).map(item => isEmailWorkspace && group.label === 'Master' ? item : { ...item, label: `${group.label}: ${item.label}` })
    return children.length ? { ...group, label: isEmailWorkspace && group.label === 'Master' ? 'Automation' : group.label, children } : null
    }).filter(Boolean)
  }, [user, isCrmWorkspace, isMasterWorkspace, isEmailWorkspace])
  const entries = items.flatMap(item => item.children || [item])
  const current = entries.find(item => item.to === pathname)
  const sharedTabTitles = {
    [ROUTES.profile]: 'Profile',
    [ROUTES.workspacePrivacyPolicy]: 'Privacy Policy',
    [ROUTES.workspaceTermsConditions]: 'Terms & Conditions',
  }
  const title = current?.label || sharedTabTitles[pathname] || pathname.split('/').filter(Boolean).pop()?.replaceAll('-', ' ') || 'Dashboard'
  const leadTabTitles = { [ROUTES.crmDashboard]: 'Dashboard', [ROUTES.crmTotalLeads]: 'Total Leads', [ROUTES.crmAutoLeads]: 'Auto Leads', [ROUTES.crmLeadForm]: 'Lead Form' }
  const isSharedTab = path => Object.prototype.hasOwnProperty.call(sharedTabTitles, path)
  const isWorkspaceTab = tab => isSharedTab(tab.path) || (isCrmWorkspace ? (tab.path === ROUTES.crmDashboard || tab.path.startsWith('/lead/')) : isMasterWorkspace ? (tab.path.startsWith('/master/email/') || tab.path === ROUTES.masterLeadForm || tab.path === ROUTES.castingMaster) : isEmailWorkspace ? (tab.path === ROUTES.dashboard || tab.path.startsWith('/email-marketing/')) : true)
  const workspaceLabel = isCrmWorkspace ? 'Lead' : isMasterWorkspace ? 'Master' : isEmailWorkspace ? 'Email Automation' : 'CRM'
  const visibleTabs = tabs.filter(isWorkspaceTab).map(tab => {
    if (isSharedTab(tab.path)) return { ...tab, title: sharedTabTitles[tab.path], crmTitle: workspaceLabel }
    if (isCrmWorkspace) return { ...tab, title: leadTabTitles[tab.path] || tab.title.replace(/^CRM:\s*/, ''), crmTitle: 'Lead' }
    if (isMasterWorkspace) return { ...tab, title: tab.path === ROUTES.masterLeadForm ? 'Lead Extraction Master' : tab.path === ROUTES.castingMaster ? 'Casting Master' : tab.title.replace(/^Admin:/, 'Email Master:'), crmTitle: 'Master' }
    if (isEmailWorkspace) return { ...tab, title: tab.path === ROUTES.dashboard ? 'Dashboard' : tab.title, crmTitle: 'Email Automation' }
    return tab
  })
  useEffect(() => {
    if (!user) return
    setTabs(old => old.some(tab => tab.path === pathname) ? old : [...old, { id: pathname, path: pathname, title, crmTitle: workspaceLabel, tone: 'rose' }])
  }, [pathname, title, user, workspaceLabel])
  useEffect(() => {
    try { sessionStorage.setItem(TABS_STORAGE_KEY, JSON.stringify(tabs)) } catch { /* Storage may be unavailable. */ }
  }, [tabs])
  useEffect(() => { localStorage.setItem('crm-shell-theme', theme) }, [theme])
  if (isLoading) return <div className="app-loading">Loading your workspace…</div>
  if (!user) return <Navigate to={ROUTES.login} replace />
  const closeTab = id => {
    const remaining = tabs.filter(tab => tab.id !== id)
    setTabs(remaining)
    if (id === pathname) navigate(remaining.filter(isWorkspaceTab).at(-1)?.path || (isCrmWorkspace ? ROUTES.crmDashboard : isMasterWorkspace ? ROUTES.users : ROUTES.dashboard))
  }
  return <div className={`app-shell ${theme === 'dark' ? 'dark-theme' : ''}`}>
    <Sidebar theme={theme} items={items} initialActiveItem={current?.label || ''} brandSubtitle={workspaceLabel} isMobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} onNavigate={label => { const item = entries.find(entry => entry.label === label); if (item) navigate(item.to) }} onHomeClick={() => navigate(ROUTES.hub)} />
    <main className="app-main">
      <div className="crm-shell-bars">
      <Header theme={theme} onToggleTheme={() => setTheme(value => value === 'dark' ? 'light' : 'dark')} onMenuClick={() => setMobileOpen(true)} title={workspaceLabel} subtitle={isMasterWorkspace ? 'Manage your email master operations.' : isEmailWorkspace ? 'Manage your email campaigns and performance.' : 'Manage your leads and customer relationships.'} onGoHome={() => navigate(ROUTES.hub)} onProfileNavigate={navigate} onLogout={async () => { await logout(); navigate(ROUTES.login) }} />
      <WorkspaceTabBar tabs={visibleTabs} activeTabId={pathname} onTabChange={tab => navigate(tab.path)} onCloseTab={closeTab} onCloseOthers={() => setTabs(tabs.filter(tab => !isWorkspaceTab(tab) || tab.path === pathname))} onHomeClick={() => navigate(ROUTES.hub)} />
      </div>
      <div className="crm-shell-content"><ErrorBoundary key={pathname} fallbackTitle="Unable to load this workspace page"><Outlet /></ErrorBoundary></div>
    </main>
  </div>
}
