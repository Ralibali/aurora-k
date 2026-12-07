import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { demoAssignments } from '@/lib/demo-data';
import { assignmentInvoicePricing } from '@/lib/invoice-readiness';
import { formatSwedishDateTime } from '@/lib/format';
import { usePageMeta } from '@/lib/use-page-meta';

export default function PublicDemoPage() {
  const [params] = useSearchParams();
  const staffing = params.get('type') === 'bemanning';
  const showInvoice = !staffing && params.get('steg') === 'fakturaunderlag';
  const initialOrder = showInvoice ? demoAssignments.find(item => item.status === 'completed') : demoAssignments[0];
  const [selected, setSelected] = useState(initialOrder?.id ?? demoAssignments[0].id);
  const order = demoAssignments.find(item => item.id === selected) ?? demoAssignments[0];
  const basis = assignmentInvoicePricing({
    ...order,
    customer: order.customer && {
      pricing_type: order.customer.pricing_type ?? null,
      price_per_hour: order.customer.price_per_hour ?? null,
      price_per_delivery: order.customer.price_per_delivery ?? null,
    },
  });
  const title = staffing ? 'Bemanningsdemo' : 'Åkeridemo';
  usePageMeta({title: title + ' | Aurora Transport',description:'Utforska exempeluppdrag med fiktiva uppgifter.',canonical:"https://auroratransport.se/demo",noindex:true});
  return <main className="mx-auto max-w-5xl space-y-8 p-6 md:p-12">
    <Link to="/">Aurora Transport</Link>
    <header><h1 className="text-3xl font-semibold">{title}</h1><p className="mt-2 text-muted-foreground">Välj ett exempeluppdrag för att se körordern. Alla uppgifter i demon är fiktiva.</p></header>
    <div className="grid gap-6 md:grid-cols-2">
      <section aria-label="Exempeluppdrag" className="space-y-2">{demoAssignments.map(item =>
        <button key={item.id} onClick={()=>setSelected(item.id)} aria-pressed={selected === item.id} className="block w-full rounded-lg border px-4 py-3 text-left aria-pressed:border-primary aria-pressed:bg-muted">
          <span className="block font-medium">{item.title}</span><span className="text-sm text-muted-foreground">{item.customer?.name}</span>
        </button>)}</section>
      <section className="h-fit space-y-4 rounded-lg border p-5" aria-live="polite">
        <h2 className="text-xl font-semibold">{order.title}</h2>
        <dl className="space-y-3">{[[staffing ? 'Medarbetare' : 'Förare',order.driver?.full_name],['Kund',order.customer?.name],['Adress',order.address],['Instruktioner',order.instructions]].map(([label,value]) => value && <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd>{value}</dd></div>)}</dl>
        {!staffing && <div className="space-y-3 border-t pt-4">
          <h3 className="font-semibold">Förarens tidrapport</h3>
          {order.actual_start ? <p>Start {formatSwedishDateTime(order.actual_start)}.
            {order.actual_stop ? ` Slut ${formatSwedishDateTime(order.actual_stop)}.` : ' Körningen pågår.'}
          </p> : <p>Föraren har ännu inte startat körningen.</p>}
          <h3 className="font-semibold">Fakturaunderlag</h3>
          {order.status === 'completed' && basis.amount !== null && basis.unitPrice !== null
            ? <p>{basis.quantity.toLocaleString('sv-SE')} {basis.unit} × {basis.unitPrice.toLocaleString('sv-SE')} kr = <strong>{basis.amount.toLocaleString('sv-SE')} kr exkl. moms</strong> före tillägg. Åkeriet granskar underlaget före fakturering.</p>
            : <p>Kontoret kan granska underlaget när körningen är slutförd och priset finns på uppdraget.</p>}
        </div>}
      </section>
    </div><Link to="/boka-demo" className="inline-block font-medium underline">Boka en genomgång</Link>
  </main>;
}
