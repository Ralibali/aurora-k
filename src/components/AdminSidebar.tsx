import { useEffect, useRef, useState } from 'react';
import { LogOut, Shield, ChevronDown } from 'lucide-react';
import { primarySections, secondarySections } from '@/lib/admin-navigation';
import { toast } from 'sonner';
import { NavLink } from '@/components/NavLink';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { AuroraBrand } from '@/components/AuroraBrand';

import { useUnreadPortalMessages } from '@/hooks/useUnreadPortalMessages';

export function AdminSidebar() {
  const { user, isPlatformAdmin, signOut } = useAuth();
  const { unreadCount } = useUnreadPortalMessages();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [signingOut, setSigningOut] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const [showMore, setShowMore] = useState(() => {
    try { return localStorage.getItem('sidebar-expanded') === 'true'; }
    catch { return false; }
  });

  // The menu is longer than a small screen. Keep the current page in sight.
  useEffect(() => {
    const list = nav.current;
    const current = list?.querySelector('[aria-current="page"]')?.getBoundingClientRect();
    if (!list || !current) return;
    const view = list.getBoundingClientRect();
    if (current.bottom > view.bottom) list.scrollTop += current.bottom - view.bottom + 12;
    else if (current.top < view.top) list.scrollTop -= view.top - current.top + 12;
  }, [pathname]);

  const toggle = () => setShowMore(v => {
    try { localStorage.setItem('sidebar-expanded', String(!v)); } catch { /* Navigation still works when storage is disabled. */ }
    return !v;
  });

  const handleLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      navigate('/');
    } catch { toast.error('Utloggningen misslyckades. Försök igen.'); }
    finally { setSigningOut(false); }
  };

  const fullName = user?.user_metadata?.full_name || 'Administratör';
  const initials = fullName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  // Keep the active destination visible even if the full menu is collapsed.
  const sections = primarySections.map(section => {
    const extra = secondarySections.find(item => item.label === section.label)?.items ?? [];
    const visibleExtras = showMore ? extra : extra.filter(item => pathname === item.url || pathname.startsWith(`${item.url}/`));
    return { ...section, items: [...section.items, ...visibleExtras] };
  });

  return (
    <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 admin-sidebar w-60 bg-card z-40 border-r border-border">
      <Link to="/admin" className="admin-sidebar-brand shrink-0 border-b px-5 py-6" aria-label="Aurora Transport – översikt">
        <AuroraBrand compact tone="inverse" />
        <span className="mt-1.5 block text-xs text-muted-foreground">Transportledning</span>
      </Link>

      {/* Navigation */}
      <nav ref={nav} id="admin-sidebar-navigation" aria-label="Administration" className="flex-1 overflow-y-auto py-3 scrollbar-hide">
        {sections.map((section) => (
          <div key={section.label} className="mb-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-[0.12em] px-5 mt-4 mb-1.5">
              {section.label}
            </p>
            {section.items.map((item) => (
              <NavLink
                key={item.url}
                to={item.url}
                end={'end' in item && item.end === true}
                className="admin-nav-item group relative mx-3 flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                activeClassName="admin-nav-active"
              >
                <item.icon className="h-4 w-4 shrink-0 transition-colors group-hover:text-foreground" />
                <span className="flex-1 truncate">{item.title}</span>
                {item.url === '/admin/customers' && unreadCount > 0 && (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-xs font-bold text-destructive-foreground">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        ))}

        {/* Toggle more/less */}
        <div className="px-2 mt-4">
          <button
            onClick={toggle}
            aria-expanded={showMore}
            aria-controls="admin-sidebar-navigation"
            className="flex items-center gap-2 px-3 py-2 rounded-md text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors w-full"
          >
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showMore ? 'rotate-180' : ''}`} />
            {showMore ? 'Visa mindre' : 'Fler funktioner'}
          </button>
        </div>
      </nav>

      {/* Plattformsadmin Link */}
      {isPlatformAdmin && (
        <div className="shrink-0 border-t border-border px-2 py-2">
          <Link
            to="/platform"
            className="flex items-center gap-3 rounded-md px-4 py-2 text-sm text-[#ffeab8] transition-colors hover:bg-white/10"
          >
            <Shield className="h-4 w-4" />
            <span>Plattformsadmin</span>
          </Link>
        </div>
      )}

      {/* Footer - User */}
      <div className="shrink-0 border-t border-border p-4">
        <div className="flex items-center gap-3">
          <div className="admin-user-avatar flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
            <span className="text-xs font-semibold">{initials}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-foreground truncate">{fullName}</p>
            <p className="text-xs text-muted-foreground">Administratör</p>
          </div>
          <button
            onClick={handleLogout}
            disabled={signingOut}
            className="text-muted-foreground hover:bg-muted hover:text-foreground transition-colors disabled:opacity-50 min-h-11 min-w-11 inline-flex items-center justify-center"
            title="Logga ut" aria-label="Logga ut"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
