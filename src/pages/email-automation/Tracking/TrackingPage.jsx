import { useEffect, useState } from 'react'
import { trackingApi } from '../../../api/tracking.api'
export function TrackingPage() {
  const [rows,setRows]=useState([]); const [error,setError]=useState('');
  useEffect(()=>{trackingApi.report('?limit=100').then(r=>setRows(r.data||[])).catch(e=>setError(e.message||'Unable to load tracking report.'))},[]);
  return (
    <section className="max-w-[1600px] mx-auto text-[#102a56] dark:text-slate-100">
      <header className="mb-5">
        <h1 className="m-0 text-2xl font-extrabold">All Tracking Report</h1>
        <p className="mt-1 mb-0 text-[13px] text-[#6d82a3] dark:text-slate-400">Live email delivery and engagement activity for all users.</p>
      </header>
      {error&&<p className="mb-4 px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 text-xs">{error}</p>}
      <div className="overflow-x-auto rounded-2xl border border-[#e0e9f5] dark:border-[#1e354b] bg-white dark:bg-[#0f2030]">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead><tr className="bg-[#f5f8fe] dark:bg-[#132940] border-b border-[#e5edf7] dark:border-[#1e354b] text-[#516b94] dark:text-slate-300 text-[11px] uppercase"><th className="py-3 px-4">Lead</th><th className="py-3 px-4">Owner</th><th className="py-3 px-4">Subject</th><th className="py-3 px-4">Business Type</th><th className="py-3 px-4">Step</th><th className="py-3 px-4">Status</th><th className="py-3 px-4">Sent</th><th className="py-3 px-4">Opened</th><th className="py-3 px-4">Clicks</th></tr></thead>
          <tbody className="divide-y divide-[#edf2f8] dark:divide-[#1e354b]">{rows.map((row,index)=><tr key={`${row.lead_email}-${index}`} className="hover:bg-[#f8fbff] dark:hover:bg-[#132940]/70"><td className="py-3 px-4">{row.lead_name}<small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">{row.lead_email}</small></td><td className="py-3 px-4">{row.full_name}<small className="block text-[11px] text-[#6d82a3] dark:text-slate-400">{row.email}</small></td><td className="py-3 px-4">{row.subject}</td><td className="py-3 px-4">{row.business_type||'—'}</td><td className="py-3 px-4">{row.step}</td><td className="py-3 px-4">{row.status_badge}</td><td className="py-3 px-4">{row.sent_at?new Date(row.sent_at).toLocaleString('en-IN'):'—'}</td><td className="py-3 px-4">{row.seen_at?new Date(row.seen_at).toLocaleString('en-IN'):'—'}</td><td className="py-3 px-4">{row.total_clicks||0}</td></tr>)}{!rows.length&&!error&&<tr><td colSpan="9" className="py-10 px-4 text-center text-[#6d82a3] dark:text-slate-400">No tracking records found.</td></tr>}</tbody>
        </table>
      </div>
    </section>
  )
}
