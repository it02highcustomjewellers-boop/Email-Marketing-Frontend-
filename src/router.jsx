import { lazy } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { AdminLayout } from "./components/layout/AdminLayout";
import {
  CrmPage,
  LegacyCrmRedirect,
  LegacyDashboardRedirect,
  RoutePermissionGate,
} from "./components/routing/RouteGuards";
import { ROUTES } from "./config/routes";
import { dashboardReports } from "./pages/email-automation/Dashboard/dashboardReports";

const lazyNamed = (loader, name) =>
  lazy(() => loader().then((module) => ({ default: module[name] })));

const IntegrationsPage = lazyNamed(() => import("./pages/email-automation/Integrations/IntegrationsPage"), "IntegrationsPage");
const LoginPage = lazyNamed(() => import("./pages/Auth/LoginPage"), "LoginPage");
const SignupPage = lazyNamed(() => import("./pages/Auth/SignupPage"), "SignupPage");
const ComingSoonPage = lazyNamed(() => import("./pages/system/ComingSoonPage"), "ComingSoonPage");
const DashboardPage = lazyNamed(() => import("./pages/email-automation/Dashboard/DashboardPage"), "DashboardPage");
const DashboardLeadsPage = lazyNamed(() => import("./pages/email-automation/Dashboard/DashboardLeadsPage"), "DashboardLeadsPage");
const DashboardMailTrackingPage = lazyNamed(() => import("./pages/email-automation/Dashboard/DashboardMailTrackingPage"), "DashboardMailTrackingPage");
const AllActivitiesPage = lazyNamed(() => import("./pages/email-automation/Dashboard/AllActivitiesPage"), "AllActivitiesPage");
const NotFoundPage = lazyNamed(() => import("./pages/system/NotFoundPage"), "NotFoundPage");
const ErrorPage = lazyNamed(() => import("./pages/system/ErrorPage"), "ErrorPage");
const MaintenancePage = lazyNamed(() => import("./pages/system/MaintenancePage"), "MaintenancePage");
const PrivacyPolicyPage = lazyNamed(() => import("./pages/system/PrivacyPolicyPage"), "PrivacyPolicyPage");
const TermsConditionsPage = lazyNamed(() => import("./pages/system/TermsConditionsPage"), "TermsConditionsPage");
const ProfilePage = lazyNamed(() => import("./pages/master/Users/ProfilePage"), "ProfilePage");
const SequencesPage = lazyNamed(() => import("./pages/email-automation/Sequences/SequencesPage"), "SequencesPage");
const UsersPage = lazyNamed(() => import("./pages/master/Users/UsersPage"), "UsersPage");
const LeadsPage = lazyNamed(() => import("./pages/master/Leads"), "LeadsPage");
const InterestedLeadsPage = lazyNamed(() => import("./pages/email-automation/InterestedLeads"), "InterestedLeadsPage");
const MasterInterestedLeadsPage = lazyNamed(() => import("./pages/email-automation/InterestedLeads"), "MasterInterestedLeadsPage");
const TrackingPage = lazyNamed(() => import("./pages/email-automation/Tracking"), "TrackingPage");
const GeneratedQrsPage = lazyNamed(() => import("./pages/email-automation/SocialLinks/SocialLinksPage"), "GeneratedQrsPage");
const SocialLinksPage = lazyNamed(() => import("./pages/email-automation/SocialLinks/SocialLinksPage"), "SocialLinksPage");
const BusinessLinksPage = lazyNamed(() => import("./pages/email-automation/BusinessLinks/BusinessLinksPage"), "BusinessLinksPage");
const ProductLinksPage = lazyNamed(() => import("./pages/email-automation/ProductLinks/ProductLinksPage"), "ProductLinksPage");
const MasterLeadsPage = lazyNamed(() => import("./pages/master/MasterLeads"), "MasterLeadsPage");
const MasterTrackingPage = lazyNamed(() => import("./pages/master/MasterTracking"), "MasterTrackingPage");
const CreateSequencePage = lazyNamed(() => import("./pages/email-automation/Sequences/CreateSequencePage"), "CreateSequencePage");
const LandingPage = lazyNamed(() => import("./pages/Public/LandingPage"), "LandingPage");
const MasterManagementPage = lazy(() => import("./pages/system/MasterManagementPage"));
const CrmWorkspacePage = lazy(() => import("./pages/lead/CrmWorkspacePage"));
const CrmTotalLeadsPage = lazy(() => import("./pages/lead/CrmTotalLeadsPage"));
const AutoLeadsPage = lazy(() => import("./pages/lead/AutoLeadsPage"));
const CrmLeadFormPage = lazy(() => import("./pages/lead/CrmLeadFormPage"));
const LeadFormPage = lazy(() => import("./pages/master/LeadFormPage"));
const CastingMasterPage = lazy(() => import("./pages/master/CastingMasterPage"));

const comingSoonRoutes = [
  [ROUTES.dashboard, "Dashboard"],
  [ROUTES.users, "Users"],
  [ROUTES.leads, "Leads"],
  [ROUTES.sequences, "Sequences"],
  [ROUTES.interestedLeads, "Interested Leads"],
  [ROUTES.tracking, "All Tracking Report"],
  [ROUTES.socialLinks, "Social Link"],
  [ROUTES.businessLinks, "Link"],
  [ROUTES.productLinks, "Product Links"],
  [ROUTES.integrations, "Integrations"],
  [ROUTES.masterLeads, "Master Leads"],
  [ROUTES.masterSequences, "Master Sequences"],
  [ROUTES.masterTracking, "Master Tracking Report"],
  [ROUTES.masterInterestedLeads, "Master Interested Leads"],
];

const [, ...innerRoutes] = comingSoonRoutes;

const legacyRouteRedirects = [
  ["/admin/users", ROUTES.users],
  ["/admin/leads", ROUTES.leads],
  ["/admin/sequences", ROUTES.sequences],
  ["/admin/interested-leads", ROUTES.interestedLeads],
  ["/admin/tracking", ROUTES.tracking],
  ["/users", ROUTES.users],
  ["/leads", ROUTES.leads],
  ["/sequences", ROUTES.sequences],
  ["/interested-leads", ROUTES.interestedLeads],
  ["/tracking", ROUTES.tracking],
  ["/social-links", ROUTES.socialLinks],
  ["/social-links/qr-codes", ROUTES.generatedQrs],
  ["/business-links", ROUTES.businessLinks],
];

export const router = createBrowserRouter([
  { path: "/landing-page", element: <LandingPage /> },
  { path: ROUTES.privacyPolicy, element: <PrivacyPolicyPage /> },
  { path: ROUTES.termsConditions, element: <TermsConditionsPage /> },
      {
        path: ROUTES.workspacePrivacyPolicy,
        element: <PrivacyPolicyPage />,
      },
      {
        path: ROUTES.workspaceTermsConditions,
        element: <TermsConditionsPage />,
      },
  { path: ROUTES.login, element: <LoginPage /> },
  { path: ROUTES.signup, element: <SignupPage /> },
  { path: ROUTES.hub, element: <MasterManagementPage /> },
  {
    element: <AdminLayout />,
    children: [
      { index: true, element: <Navigate to={ROUTES.hub} replace /> },
      { path: ROUTES.masterLeadForm, element: <RoutePermissionGate appRight="leads" accessRight="viewLeads"><CrmPage Page={LeadFormPage} /></RoutePermissionGate> },
      { path: ROUTES.castingMaster, element: <RoutePermissionGate appRight="leads" accessRight="viewLeads"><CrmPage Page={CastingMasterPage} /></RoutePermissionGate> },
      { path: "/crm/*", element: <LegacyCrmRedirect /> },
      { path: "/dashboard/*", element: <LegacyDashboardRedirect /> },
      {
        path: ROUTES.crmDashboard,
        element: <RoutePermissionGate appRight="leads" accessRight="viewLeads"><CrmPage Page={CrmWorkspacePage} activePage="Dashboard" /></RoutePermissionGate>,
      },
      {
        path: ROUTES.crmTotalLeads,
        element: <RoutePermissionGate appRight="leads" accessRight="viewLeads"><CrmPage Page={CrmTotalLeadsPage} /></RoutePermissionGate>,
      },
      {
        path: ROUTES.crmAutoLeads,
        element: <RoutePermissionGate appRight="leads" accessRight="viewLeads"><CrmPage Page={AutoLeadsPage} /></RoutePermissionGate>,
      },
      {
        path: ROUTES.crmLeadForm,
        element: <RoutePermissionGate appRight="leads" accessRight="viewLeads"><CrmPage Page={CrmLeadFormPage} /></RoutePermissionGate>,
      },
      ...Object.entries(dashboardReports).filter(([key]) => key !== "leads").map(([key, report]) => ({
        path: report.path,
        element: <RoutePermissionGate appRight="dashboard" accessRight="viewDashboard">{report.kind !== "lead" ? <RoutePermissionGate appRight="trackingReport" accessRight="viewTrackingReport"><DashboardMailTrackingPage report={key} status={key === "pending" ? "Pending" : report.status || ""} activityKind={["click", "qr"].includes(report.kind) ? key : ""} label={report.label} /></RoutePermissionGate> : <DashboardLeadsPage key={key} report={key} />}</RoutePermissionGate>,
      })),
      {
        path: ROUTES.dashboard,
        element: (
          <RoutePermissionGate appRight="dashboard" accessRight="viewDashboard">
            <DashboardPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.dashboardLeads,
        element: (
          <RoutePermissionGate appRight="dashboard" accessRight="viewDashboard">
            <DashboardLeadsPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.allActivities,
        element: (
          <RoutePermissionGate appRight="dashboard" accessRight="viewDashboard">
            <AllActivitiesPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.profile,
        element: (
          <RoutePermissionGate appRight="profile" accessRight="viewOwnProfile">
            <ProfilePage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.users,
        element: (
          <RoutePermissionGate appRight="users" accessRight="viewUsers">
            <UsersPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.leads,
        element: (
          <RoutePermissionGate appRight="leads" accessRight="viewLeads">
            <LeadsPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.interestedLeads,
        element: (
          <RoutePermissionGate
            appRight="interestedLeads"
            accessRight="viewInterestedLeads"
          >
            <InterestedLeadsPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.tracking,
        element: (
          <RoutePermissionGate
            appRight="trackingReport"
            accessRight="viewTrackingReport"
          >
            <TrackingPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.socialLinks,
        element: (
          <RoutePermissionGate
            appRight="socialLinks"
            accessRight="viewSocialLinks"
          >
            <SocialLinksPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.generatedQrs,
        element: (
          <RoutePermissionGate
            appRight="socialLinks"
            accessRight="viewSocialLinks"
          >
            <GeneratedQrsPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.businessLinks,
        element: (
          <RoutePermissionGate
            appRight="businessLink"
            accessRight="viewBusinessLink"
          >
            <BusinessLinksPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.productLinks,
        element: <ProductLinksPage />,
      },
      {
        path: ROUTES.integrations,
        element: (
          <RoutePermissionGate
            appRight="integrations"
            accessRight="viewIntegrations"
          >
            <IntegrationsPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.masterLeads,
        element: (
          <RoutePermissionGate appRight="leads" accessRight="viewLeads">
            <MasterLeadsPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.masterTracking,
        element: (
          <RoutePermissionGate
            appRight="trackingReport"
            accessRight="viewTrackingReport"
          >
            <MasterTrackingPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.sequences,
        element: (
          <RoutePermissionGate appRight="sequences" accessRight="viewSequences">
            <SequencesPage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.masterSequences,
        element: (
          <RoutePermissionGate appRight="sequences" accessRight="viewSequences">
            <SequencesPage master />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.createMasterSequence,
        element: (
          <RoutePermissionGate
            appRight="sequences"
            accessRight="createSequence"
          >
            <CreateSequencePage />
          </RoutePermissionGate>
        ),
      },
      {
        path: ROUTES.masterInterestedLeads,
        element: (
          <RoutePermissionGate
            appRight="interestedLeads"
            accessRight="viewInterestedLeads"
          >
            <MasterInterestedLeadsPage />
          </RoutePermissionGate>
        ),
      },
      ...legacyRouteRedirects.map(([path, to]) => ({
        path,
        element: <Navigate to={to} replace />,
      })),
      ...innerRoutes
        .filter(
          ([path]) =>
            path !== ROUTES.integrations &&
            path !== ROUTES.users &&
            path !== ROUTES.leads &&
            path !== ROUTES.interestedLeads &&
            path !== ROUTES.tracking &&
            path !== ROUTES.socialLinks &&
            path !== ROUTES.businessLinks &&
            path !== ROUTES.productLinks &&
            path !== ROUTES.masterLeads &&
            path !== ROUTES.masterTracking &&
            path !== ROUTES.sequences &&
            path !== ROUTES.masterSequences &&
            path !== ROUTES.masterInterestedLeads,
        )
        .map(([path, title]) => ({
          path,
          element: <ComingSoonPage title={title} />,
        })),
    ],
  },
  { path: "/error/:code", element: <ErrorPage /> },
  { path: ROUTES.maintenance, element: <MaintenancePage /> },
  { path: "*", element: <NotFoundPage /> },
]);
