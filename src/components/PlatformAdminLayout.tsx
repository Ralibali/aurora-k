import { ReactNode, Suspense, useLayoutEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { PageTransition } from '@/components/PageTransition';
import {
  LayoutDashboard, Building2, HeadphonesIcon, Megaphone, LogOut, TrendingUp, UserPlus, Menu,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { AuroraBrand } from '@/components/AuroraBrand';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import '@/styles/admin-geist.css';

const navItems = [
  { to: '/platform', icon: LayoutDashboard, label: 'Översikt' },
  { to: '/platform/leads', icon: UserPlus, label: 'Leads' },
  { to: '/platform/companies', icon: Building2, label: 'Företag' },
  { to: '/platform/support', icon: HeadphonesIcon, label: 'Support' },
  { to: '/platform/announcements', icon: Megaphone, label: 'Meddelanden' },
  { to: '/platform/revenue', icon: TrendingUp, label: 'Intäkter' },
];

function PlatformNavigation({ mobile = false }: { mobile?: boolean }) {
  const { pathname } = useLocation();
  return <nav className="space-y-1 px-3 py-5" aria-label="Plattformsnavigation">{navItems.map(item => {
    const active = item.to === '/platform' ? pathname === item.to : pathname.startsWith(item.to);
    const link = <Link key={item.to} to={item.to} aria-current={active ? 'page' : undefined} className={cn('admin-nav-item flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors', active ? mobile ? 'bg-primary/10 font-semibold text-primary' : 'admin-nav-active bg-accent text-accent-foreground font-medium' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}><item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />{item.label}</Link>;
    return mobile ? <SheetClose asChild key={item.to}>{link}</SheetClose> : link;
  })}</nav>;
}

export function PlatformAdminShell() {
  const { signOut } = useAuth();
  useLayoutEffect(() => {
    document.body.classList.add('aurora-admin', 'aurora-platform');
    return () => document.body.classList.remove('aurora-admin', 'aurora-platform');
  }, []);
  return (
    <div className="admin-geist-shell min-h-screen text-foreground">
      <a href="#platform-main" className="admin-skip-link">Hoppa till innehållet</a>
      <aside className="admin-sidebar fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-border bg-card lg:flex">
        <div className="flex min-h-[84px] flex-col justify-center gap-2 border-b border-border px-6"><Link to="/platform" aria-label="Aurora Transport – plattformsöversikt"><AuroraBrand compact tone="inverse" /></Link><p className="text-[11px] text-muted-foreground">Plattformsadministration</p></div>
        <div className="flex-1 overflow-y-auto"><PlatformNavigation /></div>
        <div className="space-y-1 border-t border-border p-3">
          <Link to="/admin" className="flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><LayoutDashboard className="h-4 w-4" aria-hidden="true" />Företagsadmin</Link>
          <button onClick={signOut} className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"><LogOut className="h-4 w-4" aria-hidden="true" />Logga ut</button>
        </div>
      </aside>
      <div className="admin-content-wrap flex min-h-screen min-w-0 flex-col lg:ml-60">
        <Suspense fallback={<div role="status" className="flex flex-1 items-center justify-center gap-3 p-8 text-sm text-muted-foreground"><span className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-primary" />Laddar arbetsytan…</div>}><Outlet /></Suspense>
      </div>
    </div>
  );
}

interface PlatformLayoutProps { children: ReactNode; title: string; description?: string }

export function PlatformLayout({ children, title, description }: PlatformLayoutProps) {
  const { signOut } = useAuth();
  return (
    <>
      <header className="admin-topbar sticky top-0 z-30 flex min-h-[84px] shrink-0 items-center gap-3 border-b border-border bg-card px-5 py-4 md:px-9">
        <Sheet>
          <SheetTrigger asChild><button type="button" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border lg:hidden" aria-label="Öppna plattformsmeny"><Menu className="h-5 w-5" aria-hidden="true" /></button></SheetTrigger>
          <SheetContent side="left" className="w-[min(320px,90vw)] overflow-y-auto p-0">
            <SheetHeader className="border-b border-border px-6 py-6 text-left"><SheetTitle><AuroraBrand compact /></SheetTitle><SheetDescription>Plattformsadministration</SheetDescription></SheetHeader>
            <PlatformNavigation mobile />
            <div className="space-y-1 border-t border-border p-3"><SheetClose asChild><Link to="/admin" className="flex min-h-11 items-center gap-3 rounded-md px-3 text-sm"><LayoutDashboard size={16} aria-hidden="true" />Företagsadmin</Link></SheetClose><button onClick={signOut} className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm text-muted-foreground"><LogOut size={16} aria-hidden="true" />Logga ut</button></div>
          </SheetContent>
        </Sheet>
        <div className="min-w-0"><h1 className="truncate text-lg font-semibold leading-tight tracking-tight md:text-xl">{title}</h1>{description && <p className="mt-1 truncate text-sm text-muted-foreground">{description}</p>}</div>
      </header>
      <main id="platform-main" tabIndex={-1} className="admin-main min-w-0 flex-1 px-5 py-7 md:px-9 md:py-9"><div className="mx-auto max-w-[1600px]"><PageTransition>{children}</PageTransition></div></main>
    </>
  );
}
