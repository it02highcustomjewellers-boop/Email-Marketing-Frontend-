import {
  BarChart3,
  CircleDot,
  Database,
  Home,
  Layers3,
  Link,
  Package,
  Share2,
  ShieldCheck,
  Users,
  UserRound,
} from "lucide-react";
import { ROUTES } from "./routes";

export const navigationGroups = [
  { label: "Dashboard", to: ROUTES.dashboard, icon: Home, right: "dashboard" },
  {
    label: "CRM",
    icon: Users,
    items: [
      { label: "Dashboard", to: ROUTES.crmDashboard, icon: Home, right: "leads" },
      { label: "Total Leads", to: ROUTES.crmTotalLeads, icon: Users, right: "leads" },
      { label: "Auto Leads", to: ROUTES.crmAutoLeads, icon: CircleDot, right: "leads" },
      { label: "Lead Form", to: ROUTES.crmLeadForm, icon: UserRound, right: "leads" },
    ],
  },
  {
    label: "Admin",
    icon: Users,
    items: [
      { label: "Users", to: ROUTES.users, icon: UserRound, right: "users" },
      {
        label: "Sequences",
        to: ROUTES.sequences,
        icon: Layers3,
        right: "allSequences",
      },
      { label: "Leads", to: ROUTES.leads, icon: Users, right: "allLeads" },
      {
        label: "Interested Leads",
        to: ROUTES.interestedLeads,
        icon: CircleDot,
        right: "allInterestedLeads",
      },
      {
        label: "All Tracking Report",
        to: ROUTES.tracking,
        icon: BarChart3,
        right: "allTrackingReport",
      },
    ],
  },
  {
    label: "Master",
    icon: Database,
    items: [
      {
        label: "Social Link",
        to: ROUTES.socialLinks,
        icon: Share2,
        right: "socialLinks",
      },
      {
        label: "Link",
        to: ROUTES.businessLinks,
        icon: Link,
        right: "businessLink",
      },
      {
        label: "Product Links",
        to: ROUTES.productLinks,
        icon: Package,
      },
      { label: "Leads", to: ROUTES.masterLeads, icon: Users, right: "leads" },
      {
        label: "Sequences",
        to: ROUTES.masterSequences,
        icon: Layers3,
        right: "sequences",
      },
      {
        label: "Tracking Report",
        to: ROUTES.masterTracking,
        icon: BarChart3,
        right: "trackingReport",
      },
      {
        label: "Interested Leads",
        to: ROUTES.masterInterestedLeads,
        icon: CircleDot,
        right: "interestedLeads",
      },
    ],
  },
  {
    label: "Privacy Policy",
    to: ROUTES.workspacePrivacyPolicy,
    icon: ShieldCheck,
  },
  {
    label: "Terms and Conditions",
    to: ROUTES.workspaceTermsConditions,
    icon: ShieldCheck,
  },
];
