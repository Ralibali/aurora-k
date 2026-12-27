import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CloudUpload, Loader2, WifiOff } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { driverAssignmentPath } from '@/features/driver/assignment-flow';
import { discardRejectedDriverOperation, flushDriverOfflineQueue, legacyDriverOperationCount, listDriverOperations, nextDriverRetryAt, type DriverOfflineOperation } from '@/lib/driver-offline-queue';

export function DriverOfflineSyncRuntime() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const flushing = useRef(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [operations, setOperations] = useState<DriverOfflineOperation[]>([]);
  const [legacyCount, setLegacyCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [storageError, setStorageError] = useState('');
  const [syncError, setSyncError] = useState('');
  const revision = useRef(0);
  const refresh = useCallback(async () => {
    const request = ++revision.current;
    if (!user?.id) { setOperations([]); setLegacyCount(0); return; }
    try {
      const [rows, legacy] = await Promise.all([listDriverOperations(), legacyDriverOperationCount()]);
      if (request !== revision.current) return;
      setOperations(rows.filter(row => row.userId === user.id));
      setLegacyCount(legacy);
      setStorageError('');
    } catch { if (request === revision.current) setStorageError('Lokal lagring är inte tillgänglig. Ändringar kan inte sparas offline.'); }
  }, [user?.id]);
  const flush = useCallback(async (force = false) => {
    if (flushing.current) return;
    if (!navigator.onLine || !user?.id) return refresh();
    flushing.current = true;
    setSyncing(true);
    setSyncError('');
    try {
      const report = await flushDriverOfflineQueue({ force });
      if (report.synced) await queryClient.invalidateQueries({ queryKey: ['assignments'] });
    }
    catch { setSyncError('Kunde inte läsa eller synka mobilens sparade ändringar.'); }
    finally { flushing.current = false; setSyncing(false); await refresh(); }
  }, [refresh, user?.id, queryClient]);
  useEffect(() => {
    void refresh();
    const onlineHandler = () => { setOnline(true); void flush(true); };
    const offlineHandler = () => setOnline(false);
    const queueHandler = () => void refresh();
    const visibilityHandler = () => { if (document.visibilityState === 'visible') void flush(); };
    window.addEventListener('online', onlineHandler);
    window.addEventListener('offline', offlineHandler);
    window.addEventListener('aurora-offline-queue-change', queueHandler);
    document.addEventListener('visibilitychange', visibilityHandler);
    const interval = window.setInterval(() => { if (navigator.onLine) void flush(); }, 60_000);
    if (navigator.onLine) void flush();
    return () => {
      window.removeEventListener('online', onlineHandler);
      window.removeEventListener('offline', offlineHandler);
      window.removeEventListener('aurora-offline-queue-change', queueHandler);
      document.removeEventListener('visibilitychange', visibilityHandler);
      window.clearInterval(interval);
    };
  }, [flush, refresh]);
  // Keep the minute poll as a safety net for changes made in other tabs.
  // Wake this tab as soon as the first pending retry becomes due.
  useEffect(() => {
    if (!online || syncing || storageError || syncError || !user?.id) return;
    const due = nextDriverRetryAt(operations);
    if (due === null) return;
    const timer = window.setTimeout(() => void flush(), Math.max(1000, due - Date.now()));
    return () => window.clearTimeout(timer);
  }, [operations, online, syncing, storageError, syncError, flush, user?.id]);
  const rejected = operations.find(row => row.rejected);
  const count = operations.length;
  const sending = online && (syncing || (!syncError && count > 0 && operations.every(row => row.attempts === 0)));
  let message = 'Offline – anslut för att hämta aktuella uppdrag';
  if (storageError) message = 'Ändringar kan inte sparas offline';
  else if (rejected) message = 'En sparad ändring behöver granskas';
  else if (syncError) message = 'Synkningen misslyckades';
  else if (sending) message = 'Synkar ändringar…';
  else if (online) message = count ? `${count} ändring${count === 1 ? '' : 'ar'} väntar på synk` : 'Äldre ändringar finns i mobilen';
  else if (count) message = `Offline – ${count} ${count === 1 ? 'ändring sparad' : 'ändringar sparade'} i mobilen`;
  const lastError = storageError || syncError || operations.find(row => row.lastError)?.lastError;
  const discard = async () => {
    if (!rejected || !window.confirm('Ta bort den avvisade ändringen från denna mobil? Sparat foto och signatur för ändringen tas bort. Kontrollera uppdraget och kontakta kontoret först om beviset behöver bevaras.')) return;
    try { await discardRejectedDriverOperation(rejected.id); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Kunde inte ta bort ändringen'); }
  };
  if (online && !count && !legacyCount && !storageError && !syncError) return null;
  return <div role="status" className={`driver-sync border p-3 ${online ? 'border-warning/30 bg-warning/10' : 'border-transparent bg-[image:var(--panel)] text-[var(--ink)]'}`}>
    <div className="flex items-center gap-3">
      <div className={`rounded-xl p-2 ${online ? 'bg-warning/15' : 'bg-white/15'}`}>{online ? <CloudUpload className="h-5 w-5 text-warning" /> : <WifiOff className="h-5 w-5" />}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{message}</p>
        {lastError && <p className={`text-xs ${online ? 'text-warning' : 'text-[var(--ink-2)]'}`}>{lastError}</p>}
      </div>
      {online && count > 0 && !rejected && <Button size="sm" variant="outline" className="bg-card text-foreground" aria-label={sending ? 'Synkar ändringar' : 'Försök igen'} disabled={sending} onClick={() => void flush(true)}>{sending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Försök igen'}</Button>}
    </div>
    {rejected && <div className="mt-2 flex flex-wrap gap-2"><Button size="sm" variant="outline" asChild><Link to={driverAssignmentPath(rejected.assignmentId)}>Öppna uppdrag</Link></Button><Button size="sm" variant="outline" onClick={() => void discard()}>Ta bort avvisad ändring</Button></div>}
    {legacyCount > 0 && <p className="mt-2 text-xs">{legacyCount} äldre ändringar saknar föraridentitet och skickas inte automatiskt. Kontakta kontoret på denna mobil för att återställa dem säkert.</p>}
  </div>;
}
