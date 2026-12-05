export const dashboardReports = {
  leads: { label: "Total Leads", path: "/email-marketing/leads", kind: "lead" },
  "today-leads": { label: "Today Leads", path: "/email-marketing/today-leads", kind: "lead" },
  mails: { label: "Total Mails", path: "/email-marketing/mails", kind: "mail" },
  pending: { label: "Pending", path: "/email-marketing/pending", kind: "mail" },
  sent: { label: "Total Sent", path: "/email-marketing/sent", kind: "mail", status: "Sent" },
  opened: { label: "Total Seen", path: "/email-marketing/opened", kind: "mail", status: "Opened" },
  clicked: { label: "Total Clicked", path: "/email-marketing/clicked", kind: "click" },
  replied: { label: "Replied", path: "/email-marketing/replied", kind: "mail", status: "Replied" },
  interested: { label: "Interested", path: "/email-marketing/interested", kind: "mail", status: "Interested" },
  failed: { label: "Failed", path: "/email-marketing/failed", kind: "mail", status: "Failed" },
  "qr-scans": { label: "QR Scans", path: "/email-marketing/qr-scans", kind: "qr" },
};
