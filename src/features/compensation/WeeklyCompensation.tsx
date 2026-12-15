import { useState } from 'react';
import { reportPeriod, reportJobs } from '@/features/reports/report-period';
import { IncompleteTimes } from '@/features/reports/IncompleteTimes';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAssignments, useDrivers } from '@/hooks/useData';
import { useObRates, usePerDiemRates } from '@/hooks/useNewFeatures';
import { calculateObBreakdown, perDiemDays } from '@/lib/salary-calculation';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';

export function WeeklyCompensation() {
 const [offset,setOffset] = useState(0);
 const aq=useAssignments(), dq=useDrivers(), oq=useObRates(), pq=usePerDiemRates();
 const period = reportPeriod('week', offset);
 const loading=[aq,dq,oq,pq].some(q=>q.isLoading), failed=[aq,dq,oq,pq].some(q=>q.isError);
 const { timed: assignments, incomplete } = reportJobs(aq.data || [], period);
 const rows = (dq.data || []).map(driver => {
   const jobs = assignments.filter(a => a.assigned_driver_id === driver.id);
   const ob = calculateObBreakdown(jobs, oq.data || []);
   const perDiem = perDiemDays(jobs, pq.data || []);
   const days = {
     full: perDiem.filter(d => d.rate.type === 'full_day').length,
     half: perDiem.filter(d => d.rate.type === 'half_day').length,
   };
   const amount = ob.amount + perDiem.reduce((sum, day) => sum + Number(day.rate.amount), 0);
   return { driver, jobs, ob, days, amount };
 }).filter(r => r.jobs.length);
 return <section className="space-y-4"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg">{period.label}</h2><div className="flex items-center gap-2"><Button variant="outline" size="icon" aria-label="Föregående vecka" onClick={()=>setOffset(n=>n-1)}><ChevronLeft className="h-4 w-4" /></Button><Button variant="outline" size="icon" aria-label="Nästa vecka" onClick={()=>setOffset(n=>n+1)}><ChevronRight className="h-4 w-4" /></Button></div></div>
 {!failed && !loading && incomplete.length > 0 && <IncompleteTimes jobs={incomplete} />}
 {failed ? <p role="alert" className="rounded-2xl border p-5 text-sm">Underlaget kunde inte hämtas.<Button variant="outline" className="ml-3" onClick={()=>[aq,dq,oq,pq].forEach(q=>void q.refetch())}>Försök igen</Button></p> : loading ? <Skeleton className="h-32" /> : <div className="overflow-hidden rounded-2xl border"><Table><TableHeader><TableRow><TableHead>Förare</TableHead><TableHead>Veckostart</TableHead><TableHead className="text-right">OB-timmar</TableHead><TableHead className="text-right">Hel dag</TableHead><TableHead className="text-right">Halv dag</TableHead><TableHead className="text-right">Summa</TableHead></TableRow></TableHeader><TableBody>{rows.map(r=><TableRow key={r.driver.id}><TableCell className="font-medium">{r.driver.full_name}</TableCell><TableCell>{period.start}</TableCell><TableCell className="text-right">{r.ob.hours.toLocaleString('sv-SE',{maximumFractionDigits:2})} h</TableCell><TableCell className="text-right">{r.days.full}</TableCell><TableCell className="text-right">{r.days.half}</TableCell><TableCell className="text-right font-medium">{r.amount.toLocaleString('sv-SE',{maximumFractionDigits:2})} kr</TableCell></TableRow>)}{!rows.length && <TableRow><TableCell colSpan={6} className="py-10 text-center"><p>Inga uppdrag med registrerad tid och förare den här veckan.</p><Button className="mt-4" variant="outline" asChild><Link to="/admin/reports">Öppna tidrapporter</Link></Button></TableCell></TableRow>}</TableBody></Table></div>}
 <p className="text-xs text-muted-foreground">Summa visar OB och traktamente enligt era sparade ersättningsnivåer.</p>
 </section>;
}
