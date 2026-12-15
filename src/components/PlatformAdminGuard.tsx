import { ReactNode, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

export function PlatformAdminGuard({ children }: { children: ReactNode }) {
  const location = useLocation();
  const { user, isPlatformAdmin, loading, error, retrySession } = useAuth();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) { setSlow(false); return; }
    const timer = window.setTimeout(() => setSlow(true), 4000);
    return () => window.clearTimeout(timer);
  }, [loading]);

  if (loading || error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        {error ? <p role="alert">{error}</p> : (
          <p role="status" className="text-sm text-muted-foreground">
            {slow ? 'Behörighetskontrollen tar längre tid än väntat.' : 'Kontrollerar behörighet…'}
          </p>
        )}
        {(slow || error) && <Button variant="outline" onClick={retrySession}>Försök igen</Button>}
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search + location.hash }} />;
  if (!isPlatformAdmin) return <Navigate to="/admin" replace />;

  return <>{children}</>;
}
