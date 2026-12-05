import { ReactNode, Suspense, useEffect, useLayoutEffect } from 'react';
import { PageTransition } from '@/components/PageTransition';
import { AdminSidebar } from '@/components/AdminSidebar';
import { MobileTabBar } from '@/components/MobileTabBar';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Search, CircleOff, Plus, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import '@/styles/admin-geist.css';
import { CommandPalette } from '@/components/admin/CommandPalette';
import { DemoBanner } from '@/components/admin/DemoBanner';
import { AssignmentCustomerStatusRuntime } from '@/components/admin/AssignmentCustomerStatusRuntime';
import { DemoModeProvider, useDemoMode } from '@/hooks/useDemoMode';
import { toast } from 'sonner';
import { OPEN_ADMIN_COMMAND_EVENT } from '@/lib/admin-navigation';

export function AdminShell() {
  useLayoutEffect(() => {
    document.body.classList.add('aurora-admin');
    return () => document.body.classList.remove('aurora-admin');
  }, []);
  return (
    <DemoModeProvider>
      <div className="admin-geist-shell min-h-screen text-foreground">
        <a href="#admin-main" className="admin-skip-link">Hoppa till innehållet</a>
        <AdminSidebar />
        <MobileTabBar />
        <CommandPalette />
        <AssignmentCustomerStatusRuntime />
        <div className="admin-content-wrap md:ml-60 flex min-h-screen min-w-0 flex-col pb-16 md:pb-0">
          <Suspense fallback={<div role="status" className="flex flex-1 items-center justify-center gap-3 p-8 text-sm text-muted-foreground"><span className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-primary" />Laddar arbetsytan…</div>}>
            <Outlet />
          </Suspense>
        </div>
      </div>
    </DemoModeProvider>
  );
}

interface AdminLayoutProps {
  children: ReactNode;
  title: string;
  description?: string;
  actions?: ReactNode;
}

function DemoToggle() {
  const { enabled, disable } = useDemoMode();
  if (!enabled) return null;
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => {
        disable();
        toast('Exempeldata borttagen', { description: 'Du ser nu din riktiga data.', duration: 3000 });
      }}
      className="hidden h-11 gap-2 border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100 lg:inline-flex"
      title="Ta bort exempeldata"
    >
      <CircleOff className="h-3.5 w-3.5" />
      Ta bort exempeldata
    </Button>
  );
}

function SearchTrigger() {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  const trigger = () => {
    window.dispatchEvent(new Event(OPEN_ADMIN_COMMAND_EVENT));
  };
  return (
    <button aria-label="Sök funktioner" aria-haspopup="dialog" onClick={trigger} className="admin-search-trigger inline-flex h-11 items-center gap-2.5 rounded-lg border px-3 text-sm text-muted-foreground transition-colors hover:text-foreground lg:min-w-[220px]">
      <Search className="h-3.5 w-3.5" />
      <span className="hidden lg:block flex-1 text-left">Sök funktioner…</span>
      <kbd className="hidden items-center gap-0.5 rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground lg:inline-flex">{isMac ? '⌘' : 'Ctrl'}K</kbd>
    </button>
  );
}

export function AdminLayout({ children, title, description, actions }: AdminLayoutProps) {
  const { pathname } = useLocation();
  useEffect(() => { document.title = `${title} | Aurora Transport`; }, [title]);
  return (
    <>
      <DemoBanner />
      <header className="admin-topbar sticky top-0 z-30 shrink-0 border-b bg-background px-5 py-4 md:px-9">
        <div className="mx-auto flex max-w-[1600px] items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Link to="/admin" className="hidden shrink-0 text-sm text-muted-foreground hover:text-foreground xl:inline-flex">Arbetsyta</Link>
              <ChevronRight aria-hidden="true" className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground/60 xl:block" />
              <h1 className="truncate text-lg font-semibold leading-tight tracking-tight text-foreground md:text-xl">{title}</h1>
            </div>
            {description && <p className="mt-0.5 truncate text-xs text-muted-foreground md:text-sm">{description}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <SearchTrigger />
            <DemoToggle />
            {pathname !== '/admin/assignments/new' && <Button asChild className="admin-new-job"><Link to="/admin/assignments/new" aria-label="Nytt uppdrag"><Plus className="h-4 w-4" /><span className="hidden sm:inline">Nytt uppdrag</span><span className="sm:hidden">Nytt</span></Link></Button>}
          </div>
        </div>
      </header>
      <main id="admin-main" tabIndex={-1} className="admin-main flex-1 min-w-0 px-5 py-7 pb-24 md:px-9 md:py-9 md:pb-10">
        <div className="mx-auto max-w-[1600px]">
          <PageTransition>{actions && <div className="mb-5 flex flex-wrap justify-end gap-2">{actions}</div>}{children}</PageTransition>
        </div>
      </main>
    </>
  );
}
