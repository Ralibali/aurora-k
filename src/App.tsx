import { lazy, Suspense, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CookieConsent } from "@/components/CookieConsent";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { SubscriptionGuard } from "@/components/SubscriptionGuard";
import { PlatformAdminGuard } from "@/components/PlatformAdminGuard";
import { isWorkspacePath } from "@/lib/workspace-path";
const AdminShell = lazy(() => import("@/components/AdminLayout").then(module => ({ default: module.AdminShell })));
const DriverLayout = lazy(() => import("@/components/DriverLayout").then(module => ({ default: module.DriverLayout })));
const PlatformAdminShell = lazy(() => import("@/components/PlatformAdminLayout").then(module => ({ default: module.PlatformAdminShell })));
import { DriverPushNotifications } from "@/components/DriverPushNotifications";
import FortnoxCallbackPage from "@/pages/FortnoxCallbackPage";
import AuthConfirmationPage from "@/pages/AuthConfirmationPage";

import { StandaloneDemoPage } from './components/MobileConversionShell';
import LandingPage from "./pages/LandingPageV3";
const FortnoxPage = lazy(() => import("./pages/FortnoxPage"));
const PublicBookingPage = lazy(() => import("./pages/PublicBookingPage"));
const PublicDemoPage = lazy(() => import("./pages/PublicDemoPage"));
const PublicTrackingPage = lazy(() => import("./pages/PublicTrackingPage"));
const TransportledningssystemPage = lazy(() => import("./pages/TransportledningssystemPage"));
const TidrapporteringTransportPage = lazy(() => import("./pages/TidrapporteringTransportPage"));
const VadKostarTransportledningssystemPage = lazy(() => import("./pages/VadKostarTransportledningssystemPage"));
const CoredinationAlternativPage = lazy(() => import("./pages/CoredinationAlternativPage"));
const BuyerComparisonPage = lazy(() => import("./pages/BuyerComparisonPage"));
const KonkurrentAlternativPage = lazy(() => import("./pages/KonkurrentAlternativPage"));
const TjansterPage = lazy(() => import("./pages/TjansterPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const ContactPage = lazy(() => import("./pages/ContactPage"));
const OnboardingPage = lazy(() => import("./pages/OnboardingPage"));
const JoinPage = lazy(() => import("./pages/JoinPage"));
const ForgotPasswordPage = lazy(() => import("./pages/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminAssignments = lazy(() => import("./pages/admin/AdminAssignments"));
const AdminAssignmentDetail = lazy(() => import("./pages/admin/AdminAssignmentDetail"));
const AdminNewAssignment = lazy(() => import("./pages/admin/AdminNewAssignment"));
const AdminCustomers = lazy(() => import("./pages/admin/AdminCustomers"));
const AdminCustomerDetail = lazy(() => import("./pages/admin/AdminCustomerDetail"));
const AdminNewCustomer = lazy(() => import("./pages/admin/AdminNewCustomer"));
const AdminDrivers = lazy(() => import("./pages/admin/AdminDrivers"));
const AdminInvoices = lazy(() => import("./pages/admin/AdminInvoices"));
const AdminNewInvoice = lazy(() => import("./pages/admin/AdminNewInvoice"));
const AdminInvoiceBasis = lazy(() => import("./pages/admin/AdminInvoiceBasis"));
const AdminReports = lazy(() => import("./pages/admin/AdminReports"));
const AdminStatistics = lazy(() => import("./pages/admin/AdminStatistics"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminDriverSettings = lazy(() => import("./pages/admin/AdminDriverSettings"));
const AdminLiveMap = lazy(() => import("./pages/admin/AdminLiveMap"));
const AdminCalendar = lazy(() => import("./pages/admin/AdminCalendar"));
const AdminArticles = lazy(() => import("./pages/admin/AdminArticles"));
const AdminVehicles = lazy(() => import("./pages/admin/AdminVehicles"));
const AdminTelematics = lazy(() => import("./pages/admin/AdminTelematics"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminOrderTemplates = lazy(() => import("./pages/admin/AdminOrderTemplates"));
const AdminAbsences = lazy(() => import("./pages/admin/AdminAbsences"));
const AdminCompliance = lazy(() => import("./pages/admin/AdminCompliance"));
const AdminApprovals = lazy(() => import("./pages/admin/AdminApprovals"));
const AdminInvoiceTemplates = lazy(() => import("./pages/admin/AdminInvoiceTemplates"));
const AdminNotifications = lazy(() => import("./pages/admin/AdminNotifications"));
const AdminBookingRequests = lazy(() => import("./pages/admin/AdminBookingRequests"));
const AdminExternalResources = lazy(() => import("./pages/admin/AdminExternalResources"));
const AdminSatisfaction = lazy(() => import("./pages/admin/AdminSatisfaction"));
const AdminEnvironment = lazy(() => import("./pages/admin/AdminEnvironment"));
const AdminApiDocs = lazy(() => import("./pages/admin/AdminApiDocs"));
const AdminRouteOptimizer = lazy(() => import("./pages/admin/AdminRouteOptimizer"));
const AdminCompensation = lazy(() => import("./pages/admin/AdminCompensation"));
const AdminAuditLog = lazy(() => import("./pages/admin/AdminAuditLog"));
const AdminRecurringSeries = lazy(() => import("./pages/admin/AdminRecurringSeries"));
const CustomerPortal = lazy(() => import("./pages/CustomerPortal"));
const DriverAssignments = lazy(() => import("./pages/driver/DriverAssignments"));
const DriverAssignmentDetail = lazy(() => import("./pages/driver/DriverAssignmentDetail"));
const DriverProfile = lazy(() => import("./pages/driver/DriverProfile"));
const DriverTimeReport = lazy(() => import("./pages/driver/DriverTimeReport"));
const DriverInvoices = lazy(() => import("./pages/driver/DriverInvoices"));
const PlatformDashboard = lazy(() => import("./pages/platform/PlatformDashboard"));
const PlatformCompanies = lazy(() => import("./pages/platform/PlatformCompanies"));
const PlatformSupport = lazy(() => import("./pages/platform/PlatformSupport"));
const PlatformAnnouncements = lazy(() => import("./pages/platform/PlatformAnnouncements"));
const PlatformRevenue = lazy(() => import("./pages/platform/PlatformRevenue"));
const PlatformLeads = lazy(() => import("./pages/platform/PlatformLeads"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage"));
const TermsPage = lazy(() => import("./pages/TermsPage"));
const DpaPage = lazy(() => import("./pages/DpaPage"));
const BudtjanstAppPage = lazy(() => import("./pages/BudtjanstAppPage"));
const AkeriSystemPage = lazy(() => import("./pages/AkeriSystemPage"));
const TransportplaneringPage = lazy(() => import("./pages/TransportplaneringPage"));
const DigitalFoljesedelPage = lazy(() => import("./pages/DigitalFoljesedelPage"));
const KororderAppPage = lazy(() => import("./pages/KororderAppPage"));
const TransportbemanningPage = lazy(() => import("./pages/TransportbemanningPage"));
const DispatchSystemPage = lazy(() => import("./pages/DispatchSystemPage"));
const AdsBudtjanstPage = lazy(() => import("./pages/AdsBudtjanstPage"));
const AdsAkeriPage = lazy(() => import("./pages/AdsAkeriPage"));
const AdsTransportPage = lazy(() => import("./pages/AdsTransportPage"));
const AdsFlottaPage = lazy(() => import("./pages/AdsFlottaPage"));
const EditorialBlogPost = lazy(() => import("./pages/blog/EditorialBlogPost"));
const BlogIndex = lazy(() => import("./pages/BlogIndex"));
const BlogBastaDispatch = lazy(() => import("./pages/blog/BlogBastaDispatch"));
const BlogDigitaliseraBudtjanst = lazy(() => import("./pages/blog/BlogDigitaliseraBudtjanst"));
const BlogBastaTransportledningssystemSmaaAkerier = lazy(() => import("./pages/blog/BlogBastaTransportledningssystemSmaaAkerier"));
const BlogDispatchAppForare = lazy(() => import("./pages/blog/BlogDispatchAppForare"));
const BlogBemanningsbolag = lazy(() => import("./pages/blog/BlogBemanningsbolag"));
const BlogTmsVsDispatch = lazy(() => import("./pages/blog/BlogTmsVsDispatch"));
const BlogUtanBindningstid = lazy(() => import("./pages/blog/BlogUtanBindningstid"));
const BlogDigitaltKororder = lazy(() => import("./pages/blog/BlogDigitaltKororder"));
const BlogBytaDispatch = lazy(() => import("./pages/blog/BlogBytaDispatch"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

function PageLoader() {
  const { pathname } = useLocation();
  return (
    <div className={`min-h-screen flex items-center justify-center ${isWorkspacePath(pathname) ? 'bg-background' : 'marketing-page'}`} role="status" aria-live="polite" aria-label="Laddar sida">
      <div className="space-y-4 w-full max-w-md px-4">
        <div className="h-8 w-2/3 mx-auto rounded-full bg-muted motion-safe:animate-pulse" />
        <div className="h-4 w-full rounded-full bg-muted motion-safe:animate-pulse" />
        <div className="h-4 w-1/2 rounded-full bg-muted motion-safe:animate-pulse" />
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      if (hash) {
        let id = hash.slice(1);
        try { id = decodeURIComponent(id); } catch { /* Use the literal anchor. */ }
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView({ block: 'start', behavior: 'instant' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [pathname, hash]);
  return null;
}

function PublicSiteEnhancements() {
  const location = useLocation();
  const isAppRoute = location.pathname.startsWith('/admin') || location.pathname.startsWith('/driver') || location.pathname.startsWith('/platform') || location.pathname.startsWith('/portal') || location.pathname.startsWith('/onboarding') || location.pathname.startsWith('/track/') || location.pathname.startsWith('/auth/') || ['/login', '/register', '/join', '/forgot-password', '/reset-password', '/boka-demo', '/boka'].includes(location.pathname.replace(/\/$/, '')) || location.pathname.startsWith('/boka/') || location.pathname.startsWith('/integrations/');
  if (isAppRoute) return null;
  return <CookieConsent />;
}

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem={true}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster /><Sonner />
        <BrowserRouter>
          <AuthProvider>
            <ErrorBoundary>
              <ScrollToTop />
              <DriverPushNotifications />
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/demo" element={<PublicDemoPage />} />
                  <Route path="/boka-demo" element={<StandaloneDemoPage />} />
                  <Route path="/boka" element={<PublicBookingPage />} />
                  <Route path="/boka/:slug" element={<PublicBookingPage />} />
                  <Route path="/track/:token" element={<PublicTrackingPage />} />
                  <Route path="/en" element={<LandingPage />} />
                  <Route path="/en/book" element={<LandingPage />} />
                  <Route path="/transportledningssystem" element={<TransportledningssystemPage />} />
                  <Route path="/tidrapportering-transport" element={<TidrapporteringTransportPage />} />
                  <Route path="/vad-kostar-transportledningssystem" element={<VadKostarTransportledningssystemPage />} />
                  <Route path="/coredination-alternativ" element={<CoredinationAlternativPage />} />
                  <Route path="/opter-alternativ" element={<KonkurrentAlternativPage />} />
                  <Route path="/workify-alternativ" element={<KonkurrentAlternativPage />} />
                  <Route path="/hogia-transport-alternativ" element={<BuyerComparisonPage />} />
                  <Route path="/pindeliver-alternativ" element={<BuyerComparisonPage />} />
                  <Route path="/alystra-alternativ" element={<BuyerComparisonPage />} />
                  <Route path="/tjanster" element={<TjansterPage />} />
                  <Route path="/fortnox" element={<FortnoxPage />} />
                  <Route path="/pris" element={<Navigate to="/vad-kostar-transportledningssystem" replace />} />
                  <Route path="/priser" element={<Navigate to="/vad-kostar-transportledningssystem" replace />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/kontakt" element={<ContactPage />} />
                  <Route path="/onboarding" element={<OnboardingPage />} />
                  <Route path="/join" element={<JoinPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/portal" element={<CustomerPortal />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/integrations/fortnox/callback" element={<FortnoxCallbackPage />} />
                  <Route path="/auth/confirm" element={<AuthConfirmationPage />} />
                  <Route path="/om-oss" element={<AboutPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/villkor" element={<TermsPage />} />
                  <Route path="/personuppgiftsbitradesavtal" element={<DpaPage />} />
                  <Route path="/budtjanst-app" element={<BudtjanstAppPage />} />
                  <Route path="/akeri-system" element={<AkeriSystemPage />} />
                  <Route path="/transportplanering" element={<TransportplaneringPage />} />
                  <Route path="/digital-foljesedel" element={<DigitalFoljesedelPage />} />
                  <Route path="/kororder-app" element={<KororderAppPage />} />
                  <Route path="/transportbemanning" element={<TransportbemanningPage />} />
                  <Route path="/dispatch-system" element={<DispatchSystemPage />} />
                  <Route path="/ads/budtjanst" element={<AdsBudtjanstPage />} />
                  <Route path="/ads/akeri" element={<AdsAkeriPage />} />
                  <Route path="/ads/transport" element={<AdsTransportPage />} />
                  <Route path="/ads/flotta" element={<AdsFlottaPage />} />
                  <Route path="/blogg" element={<BlogIndex />} />
                  <Route path="/blogg/:slug" element={<EditorialBlogPost />} />
                  <Route path="/blogg/basta-dispatchsystemet-for-akeri-2026" element={<BlogBastaDispatch />} />
                  <Route path="/blogg/hur-digitaliserar-man-sin-budtjanst" element={<BlogDigitaliseraBudtjanst />} />
                  <Route path="/blogg/vad-kostar-ett-transportledningssystem" element={<Navigate to="/vad-kostar-transportledningssystem" replace />} />
                  <Route path="/blogg/transportledningssystem-for-sma-akerier" element={<Navigate to="/transportledningssystem" replace />} />
                  <Route path="/blogg/basta-transportledningssystemet-for-sma-akerier-2026" element={<BlogBastaTransportledningssystemSmaaAkerier />} />
                  <Route path="/blogg/transportledningssystem-for-sma-akeries" element={<Navigate to="/transportledningssystem" replace />} />
                  <Route path="/blogg/dispatch-app-forare-transport" element={<BlogDispatchAppForare />} />
                  <Route path="/blogg/bemanningsbolag-transport-system" element={<BlogBemanningsbolag />} />
                  <Route path="/blogg/skillnad-tms-dispatch-system" element={<BlogTmsVsDispatch />} />
                  <Route path="/blogg/transportapp-utan-bindningstid" element={<BlogUtanBindningstid />} />
                  <Route path="/blogg/digitalt-korordrersystem-fordelar" element={<BlogDigitaltKororder />} />
                  <Route path="/blogg/byta-dispatchsystem-guide" element={<BlogBytaDispatch />} />

                  <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><SubscriptionGuard><AdminShell /></SubscriptionGuard></ProtectedRoute>}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="assignments" element={<AdminAssignments />} />
                    <Route path="assignments/new" element={<AdminNewAssignment />} />
                    <Route path="assignment/:id" element={<AdminAssignmentDetail />} />
                    <Route path="uppdrag/:id" element={<AdminAssignmentDetail />} />
                    <Route path="assignments/:id" element={<AdminAssignmentDetail />} />
                    <Route path="customers" element={<AdminCustomers />} />
                    <Route path="customers/new" element={<AdminNewCustomer />} />
                    <Route path="customers/:id" element={<AdminCustomerDetail />} />
                    <Route path="drivers" element={<AdminDrivers />} />
                    <Route path="invoices" element={<AdminInvoices />} />
                    <Route path="invoices/new" element={<AdminNewInvoice />} />
                    <Route path="invoice-basis" element={<AdminInvoiceBasis />} />
                    <Route path="reports" element={<AdminReports />} />
                    <Route path="statistics" element={<AdminStatistics />} />
                    <Route path="settings" element={<AdminSettings />} />
                    <Route path="driver-settings" element={<AdminDriverSettings />} />
                    <Route path="live-map" element={<AdminLiveMap />} />
                    <Route path="calendar" element={<AdminCalendar />} />
                    <Route path="articles" element={<AdminArticles />} />
                    <Route path="vehicles" element={<AdminVehicles />} />
                    <Route path="telematics" element={<AdminTelematics />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="order-templates" element={<AdminOrderTemplates />} />
                    <Route path="absences" element={<AdminAbsences />} />
                    <Route path="compliance" element={<AdminCompliance />} />
                    <Route path="approvals" element={<AdminApprovals />} />
                    <Route path="invoice-templates" element={<AdminInvoiceTemplates />} />
                    <Route path="notifications" element={<AdminNotifications />} />
                    <Route path="booking-requests" element={<AdminBookingRequests />} />
                    <Route path="external-resources" element={<AdminExternalResources />} />
                    <Route path="satisfaction" element={<AdminSatisfaction />} />
                    <Route path="environment" element={<AdminEnvironment />} />
                    <Route path="api" element={<AdminApiDocs />} />
                    <Route path="routes" element={<AdminRouteOptimizer />} />
                    <Route path="compensation" element={<AdminCompensation />} />
                    <Route path="audit-log" element={<AdminAuditLog />} />
                    <Route path="recurring-series" element={<AdminRecurringSeries />} />
                  </Route>

                  <Route path="/platform" element={<PlatformAdminGuard><PlatformAdminShell /></PlatformAdminGuard>}>
                    <Route index element={<PlatformDashboard />} />
                    <Route path="companies" element={<PlatformCompanies />} />
                    <Route path="support" element={<PlatformSupport />} />
                    <Route path="announcements" element={<PlatformAnnouncements />} />
                    <Route path="revenue" element={<PlatformRevenue />} />
                    <Route path="leads" element={<PlatformLeads />} />
                  </Route>

                  <Route path="/driver" element={<ProtectedRoute requiredRole="driver"><DriverLayout /></ProtectedRoute>}>
                    <Route index element={<Navigate to="assignments" replace />} />
                    <Route path="assignments" element={<DriverAssignments />} />
                    <Route path="assignments/:id" element={<DriverAssignmentDetail />} />
                    <Route path="assignment/:id" element={<DriverAssignmentDetail />} />
                    <Route path="time-report" element={<DriverTimeReport />} />
                    <Route path="profile" element={<DriverProfile />} />
                    <Route path="invoices" element={<DriverInvoices />} />
                  </Route>
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </ErrorBoundary>
          </AuthProvider>
          <PublicSiteEnhancements />
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
