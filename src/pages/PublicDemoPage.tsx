import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { demoAssignments } from '@/lib/demo-data';
import { AuroraBrand } from '@/components/AuroraBrand';
import { usePageMeta } from '@/lib/use-page-meta';

export default function PublicDemoPage() {
  const [params] = useSearchParams();
  const staffing = params.get('type') === 'bemanning';
  const [selected, setSelected] = useState(demoAssignments[0].id);
  const order = demoAssignments.find(item => item.id === selected) ?? demoAssignments[0];
  const title = staffing ? 'Bemanningsdemo' : 'Åkeridemo';
  usePageMeta({title: title + ' | Aurora Transport',description:'Utforska exempeluppdrag med fiktiva uppgifter.',canonical:"https://auroratransport.se/demo",noindex:true});
  return <div className="marketing-page"><main className="mx-auto max-w-5xl space-y-8 p-6 md:p-12">
    <Link to="/" aria-label="Aurora Transport, startsidan" className="inline-flex min-h-11 items-center"><AuroraBrand tone="inverse" /></Link>
    <header><h1 className="text-4xl font-bold tracking-tight">{title}</h1><p className="mt-2 text-muted-foreground">Välj ett exempeluppdrag för att se körordern. Alla uppgifter i demon är fiktiva.</p></header>
    <div className="grid gap-6 md:grid-cols-2">
      <section aria-label="Exempeluppdrag" className="space-y-2">{demoAssignments.map(item =>
        <button key={item.id} onClick={()=>setSelected(item.id)} aria-pressed={selected === item.id} className="block w-full rounded-[22px] border border-transparent bg-[var(--lift)] px-5 py-3.5 text-left aria-pressed:border-[var(--edge)] aria-pressed:bg-[image:var(--panel)]">
          <span className="block font-medium">{item.title}</span><span className="text-sm text-muted-foreground">{item.customer?.name}</span>
        </button>)}</section>
      <section className="h-fit space-y-4 rounded-[28px] border border-[var(--edge)] bg-[image:var(--panel)] p-6" aria-live="polite">
        <h2 className="text-2xl font-bold tracking-tight">{order.title}</h2>
        <dl className="space-y-3">{[[staffing ? 'Medarbetare' : 'Förare',order.driver?.full_name],['Kund',order.customer?.name],['Adress',order.address],['Instruktioner',order.instructions]].map(([label,value]) => value && <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd>{value}</dd></div>)}</dl>
      </section>
    </div><Link to="/boka-demo" className="marketing-button">Boka en genomgång</Link>
  </main></div>;
}
