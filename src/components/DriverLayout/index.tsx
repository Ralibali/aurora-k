import { Suspense } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useEffectiveDriverSettings } from '@/hooks/useDriverSettings';
import { Outlet, Link } from 'react-router-dom';
import { Briefcase, Clock, Container, FileText, User } from 'lucide-react';
import { useContainers } from '@/features/containers/use-containers';
import { NavLink } from '@/components/NavLink';
import { AuroraBrand } from '@/components/AuroraBrand';
import { DriverLocationRuntime } from '@/components/DriverLocationRuntime';
import { DriverNotificationCenter } from '@/components/DriverNotificationCenter';
import { DriverDeliveryProofRuntime } from '@/components/DriverDeliveryProofRuntime';
import { DriverOfflineSyncRuntime } from '@/components/DriverOfflineSyncRuntime';
import { DriverStatusOfflineRuntime } from '@/components/DriverStatusOfflineRuntime';
import './driver-workspace.css';

export function DriverLayout() {
  const { user } = useAuth();
  const { data: driverSettings } = useEffectiveDriverSettings(user?.id);
  const { data: containers } = useContainers();
  return (
    <div className="driver-workspace min-h-screen flex flex-col">
      <a href="#driver-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:p-4">Till innehållet</a>
      <DriverLocationRuntime />
      <header className="driver-topbar pt-safe">
        <div className="driver-topbar-inner"><Link to="/driver/assignments" aria-label="Aurora Transport, mina uppdrag"><AuroraBrand /></Link><div className="flex items-center gap-3"><span className="driver-role">Förarvy</span><DriverNotificationCenter /></div></div>
      </header>
      <DriverOfflineSyncRuntime />
      <main id="driver-content" className="driver-content flex-1" tabIndex={-1}>
        <Suspense fallback={<div className="flex items-center justify-center gap-3 py-20 text-sm text-muted-foreground" role="status"><div className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-primary" />Hämtar din arbetsdag…</div>}>
          <Outlet />
          <DriverStatusOfflineRuntime />
          <DriverDeliveryProofRuntime />
        </Suspense>
      </main>
      <nav className="driver-bottom-nav" aria-label="Förarnavigation">
        <NavLink to="/driver/assignments" className="driver-nav-item" activeClassName="driver-nav-active"><Briefcase aria-hidden="true" /><span>Uppdrag</span></NavLink>
        {(driverSettings?.show_time_report ?? true) && <NavLink to="/driver/time-report" className="driver-nav-item" activeClassName="driver-nav-active"><Clock aria-hidden="true" /><span>Tidrapport</span></NavLink>}
        {!!containers?.length && <NavLink to="/driver/containers" className="driver-nav-item" activeClassName="driver-nav-active"><Container aria-hidden="true" /><span>Containrar</span></NavLink>}
        <NavLink to="/driver/invoices" className="driver-nav-item" activeClassName="driver-nav-active"><FileText aria-hidden="true" /><span>Fakturor</span></NavLink>
        <NavLink to="/driver/profile" className="driver-nav-item" activeClassName="driver-nav-active"><User aria-hidden="true" /><span>Profil</span></NavLink>
      </nav>
    </div>
  );
}
