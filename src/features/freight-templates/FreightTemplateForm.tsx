import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { SwedishDateInput } from '@/components/ui/swedish-date-input';
import { track } from '@/lib/track';
import { buildTemplate, emptyRow, templates, type TemplateKind, type TemplateValues } from './templates';

const MAX_ROWS = 30;
const input = 'mt-1 block min-h-11 w-full min-w-0 rounded-lg border bg-background px-3 py-2 text-base text-foreground';

export function FreightTemplateForm({ kind }: { kind: TemplateKind }) {
  const template = templates[kind];
  const id = useId();
  const [values, setValues] = useState<TemplateValues>({});
  const [rows, setRows] = useState(() => [emptyRow(kind)]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function download(blank: boolean) {
    setBusy(true);
    setMessage('Skapar PDF…');
    try {
      const { createTemplatePdf } = await import('./template-pdf');
      const data = buildTemplate(kind, blank ? {} : values, blank ? [] : rows);
      createTemplatePdf(data).save(data.fileName);
      setMessage(`${data.fileName} är klar. Leta bland hämtade filer om den inte öppnas.`);
      track('template_download', { template: kind, blank });
    } catch {
      setMessage('PDF-filen kunde inte skapas. Kontrollera anslutningen och försök igen.');
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void download(false);
  }

  const field = (section: 'fields' | 'notes') => template.fields.filter(item => item.section === section).map(item => {
    const props = {
      id: `${id}-${item.id}`,
      className: input,
      value: values[item.id] ?? '',
      'aria-describedby': item.hint ? `${id}-${item.id}-hint` : undefined,
    };
    const change = (value: string) => setValues(current => ({ ...current, [item.id]: value }));
    return (
      <div key={item.id} className={item.type === 'textarea' && section === 'notes' ? 'sm:col-span-2' : undefined}>
        <label htmlFor={props.id} className="font-medium">{item.label}</label>
        {item.hint && <span id={`${id}-${item.id}-hint`} className="block text-sm text-muted-foreground">{item.hint}</span>}
        {item.type === 'textarea' ? <textarea rows={2} maxLength={600} {...props} onChange={event => change(event.target.value)} />
          : item.type === 'date' ? <SwedishDateInput type="date" {...props} onValueChange={change} />
            : <input type="text" maxLength={200} autoComplete="off" {...props} onChange={event => change(event.target.value)} />}
      </div>
    );
  });

  return (
    <form onSubmit={submit} className="rounded-[24px] border border-border bg-muted/40 p-5 text-foreground sm:p-7" aria-label={`Fyll i ${template.name.toLowerCase()}`}>
      <div className="grid gap-5 sm:grid-cols-2 sm:items-end">{field('fields')}</div>
      <fieldset className="mt-7">
        <legend className="text-lg font-semibold">Gods</legend>
        {rows.map((row, rowIndex) => (
          <div key={rowIndex} role="group" aria-label={`Godsrad ${rowIndex + 1}`} className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none sm:items-end">
            {template.columns.map((column, columnIndex) => (
              <label key={column} className="min-w-0 text-sm">{column}
                <input className={input} maxLength={120} autoComplete="off" value={row[columnIndex]}
                  onChange={event => setRows(current => current.map((cells, i) => i === rowIndex ? cells.map((cell, j) => j === columnIndex ? event.target.value : cell) : cells))} />
              </label>
            ))}
            {rows.length > 1 && <Button type="button" variant="outline" className="min-h-11" onClick={() => setRows(current => current.filter((_, i) => i !== rowIndex))}>Ta bort rad {rowIndex + 1}</Button>}
          </div>
        ))}
        {rows.length < MAX_ROWS && <Button type="button" variant="outline" className="mt-4 min-h-11" onClick={() => setRows(current => [...current, emptyRow(kind)])}>Lägg till rad</Button>}
      </fieldset>
      <div className="mt-7 grid gap-5 sm:grid-cols-2">{field('notes')}</div>
      <div className="mt-7 flex flex-col gap-3 sm:flex-row">
        <Button type="submit" size="lg" disabled={busy} className="h-12 px-6">Ladda ner ifylld PDF</Button>
        <Button type="button" size="lg" variant="outline" disabled={busy} className="h-12 px-6" onClick={() => void download(true)}>Ladda ner tom mall</Button>
      </div>
      <p role="status" className="mt-3 min-h-6 text-sm">{message}</p>
      <p className="text-sm text-muted-foreground">Uppgifterna stannar i din webbläsare och försvinner när du stänger sidan. Du skriver under på papper.</p>
    </form>
  );
}
