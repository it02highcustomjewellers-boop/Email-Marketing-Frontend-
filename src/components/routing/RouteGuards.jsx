import { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { ROUTES } from "../../config/routes";
import { useAuth } from "../../hooks/useAuth";
import { setSessionUser } from "../../pages/Auth/local-auth";

const fallbackRoutes = [
  [ROUTES.dashboard, "dashboard", "viewDashboard"],
  [ROUTES.profile, "profile", "viewOwnProfile"],
  [ROUTES.users, "users", "viewUsers"],
  [ROUTES.leads, "leads", "viewLeads"],
  [ROUTES.interestedLeads, "interestedLeads", "viewInterestedLeads"],
  [ROUTES.tracking, "trackingReport", "viewTrackingReport"],
  [ROUTES.socialLinks, "socialLinks", "viewSocialLinks"],
  [ROUTES.businessLinks, "businessLink", "viewBusinessLink"],
  [ROUTES.integrations, "integrations", "viewIntegrations"],
  [ROUTES.masterLeads, "leads", "viewLeads"],
  [ROUTES.masterTracking, "trackingReport", "viewTrackingReport"],
  [ROUTES.sequences, "sequences", "viewSequences"],
  [ROUTES.masterSequences, "sequences", "viewSequences"],
  [ROUTES.masterInterestedLeads, "interestedLeads", "viewInterestedLeads"],
];

function getFirstAllowedRoute(user) {
  return fallbackRoutes.find(
    ([, appRight, accessRight]) =>
      user?.appRights?.[appRight] === true &&
      user?.accessRights?.[accessRight] === true,
  )?.[0];
}

function NoAccessiblePage() {
  return (
    <section className="coming-soon-page">
      <h2>No page access available</h2>
      <p>Your account currently has no enabled page rights. Contact an administrator to restore access.</p>
    </section>
  );
}

export function CrmPage({ Page, activePage }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => { setSessionUser(user); }, [user]);
  return <Page {...(activePage ? { activePage } : {})} onNavigate={(path) => navigate(typeof path === "string" ? path.replace(/^\/crm(?=\/|\?|$)/, "/lead") : path)} />;
}

export function LegacyCrmRedirect() {
  const { pathname, search, hash } = useLocation();
  return <Navigate to={`${pathname.replace(/^\/crm/, "/lead")}${search}${hash}`} replace />;
}

export function LegacyDashboardRedirect() {
  const { pathname, search, hash } = useLocation();
  return <Navigate to={`${pathname.replace(/^\/dashboard/, "/email-marketing")}${search}${hash}`} replace />;
}

export function RoutePermissionGate({ appRight, accessRight, children }) {
  const { user } = useAuth();
  const hasAppAccess = user?.appRights?.[appRight] === true;
  const hasAccess = user?.accessRights?.[accessRight] === true;

  if (!user) return <Navigate to={ROUTES.login} replace />;
  if (!hasAppAccess || !hasAccess) {
    const fallback = getFirstAllowedRoute(user);
    return fallback ? <Navigate to={fallback} replace /> : <NoAccessiblePage />;
  }

  return children;
}
