import { LayoutDashboard, FileText, UsersRound } from 'lucide-react'
import CrmDashboardPage from './CrmDashboardPage'

const pages = {
  Dashboard: { title: 'CRM Dashboard', description: 'Overview of your leads and customer relationships.', icon: LayoutDashboard },
  'Lead Form': { title: 'Lead Form', description: 'Create and manage your leads.', icon: FileText },
  'Total Lead': { title: 'Total Lead', description: 'View and manage all your leads.', icon: UsersRound },
}

export default function CrmWorkspacePage({ activePage, onNavigate = () => {} }) {
  if (!activePage || activePage === 'Dashboard') {
    return <CrmDashboardPage onNavigate={onNavigate} />
  }

  const { title, description, icon: Icon } = pages[activePage] ?? pages.Dashboard
  return (
    <section className="min-h-[calc(100vh-77px)] p-7 max-[700px]:p-4 bg-[#f6f9fd] dark:bg-[#071624] flex flex-col gap-5">
      <div className="max-w-[900px] p-7 max-[700px]:p-5 gap-4 flex items-center border border-[#dce7f5] dark:border-[#294965] rounded-[14px] text-[#132d5d] dark:text-[#e8f2ff] bg-white dark:bg-[#0d2133] shadow-[0_8px_25px_rgba(35,73,120,0.06)] dark:shadow-none">
        <span className="w-[52px] h-[52px] grid shrink-0 place-items-center rounded-[12px] text-[#136be7] dark:text-[#8bc4ff] bg-[#eaf3ff] dark:bg-[#133651]">
          <Icon size={25} />
        </span>
        <div>
          <h2 className="m-0 text-[24px] max-[700px]:text-[20px] font-bold">{title}</h2>
          <p className="m-0 mt-[5px] text-[#637ba4] dark:text-[#a9c3df]">{description}</p>
        </div>
      </div>
    </section>
  )
}
