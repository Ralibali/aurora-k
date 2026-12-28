import type { TemplateDocument } from './template-pdf';

export type TemplateKind = 'fraktsedel' | 'foljesedel';
export type TemplateField = { id: string; label: string; hint?: string; type?: 'text' | 'date' | 'textarea'; section: 'fields' | 'notes' };
export type TemplateValues = Record<string, string>;

export const templates: Record<TemplateKind, {
  title: string; name: string; fields: TemplateField[]; columns: string[]; signatures: string[];
}> = {
  fraktsedel: {
    title: 'FRAKTSEDEL (inrikes)',
    name: 'Fraktsedel',
    fields: [
      { id: 'sender', label: 'Avsändare', hint: 'Namn och adress', type: 'textarea', section: 'fields' },
      { id: 'carrier', label: 'Fraktförare', hint: 'Åkeriets namn och adress', type: 'textarea', section: 'fields' },
      { id: 'receiver', label: 'Mottagare', hint: 'Namn och adress', type: 'textarea', section: 'fields' },
      { id: 'pickupPlace', label: 'Ort där godset tas emot', section: 'fields' },
      { id: 'pickupDate', label: 'Dag då godset tas emot', type: 'date', section: 'fields' },
      { id: 'destination', label: 'Bestämmelseort', section: 'fields' },
      { id: 'reference', label: 'Referens', hint: 'Order eller projekt', section: 'fields' },
      { id: 'dangerous', label: 'Farligt gods', hint: 'Benämning och försiktighetsmått, annars Nej', type: 'textarea', section: 'notes' },
      { id: 'instructions', label: 'Villkor och anvisningar', hint: 'Vem betalar frakten? Avtalad tid?', type: 'textarea', section: 'notes' },
      { id: 'reservation', label: 'Fraktförarens förbehåll', hint: 'Synliga skador eller fel antal, med skäl', type: 'textarea', section: 'notes' },
    ],
    columns: ['Antal kollin', 'Märke och nummer', 'Gods och förpackning', 'Bruttovikt (kg)'],
    signatures: ['Fraktförare', 'Avsändare', 'Mottagare'],
  },
  foljesedel: {
    title: 'FÖLJESEDEL',
    name: 'Följesedel',
    fields: [
      { id: 'number', label: 'Följesedelsnummer', section: 'fields' },
      { id: 'date', label: 'Leveransdatum', type: 'date', section: 'fields' },
      { id: 'sender', label: 'Avsändare', hint: 'Namn, adress och telefon', type: 'textarea', section: 'fields' },
      { id: 'receiver', label: 'Mottagare', hint: 'Namn och leveransadress', type: 'textarea', section: 'fields' },
      { id: 'order', label: 'Ordernummer', section: 'fields' },
      { id: 'reference', label: 'Kundens referens', hint: 'Person, projekt eller märkning', section: 'fields' },
      { id: 'missing', label: 'Restnoterat', hint: 'Det som kommer senare', type: 'textarea', section: 'notes' },
      { id: 'deviation', label: 'Avvikelser vid leverans', hint: 'Skador eller sådant som fattas', type: 'textarea', section: 'notes' },
    ],
    columns: ['Artikel', 'Benämning', 'Antal', 'Kolli', 'Vikt (kg)'],
    signatures: ['Lämnat av', 'Mottaget av'],
  },
};

export const emptyRow = (kind: TemplateKind) => templates[kind].columns.map(() => '');

export function buildTemplate(kind: TemplateKind, values: TemplateValues, rows: string[][]): TemplateDocument {
  const template = templates[kind];
  const section = (name: TemplateField['section']) => template.fields
    .filter(field => field.section === name)
    .map(field => {
      const value = values[field.id]?.trim() ?? '';
      // Whoever fills in the paper by hand needs the hint. A printed value explains itself.
      return [value || !field.hint ? field.label : `${field.label}\n(${field.hint})`, value] as [string, string];
    });
  const filled = rows.filter(row => row.some(cell => cell.trim()));
  // An empty form becomes a blank sheet to print and fill in by hand.
  const goods = filled.length ? filled : Array.from({ length: 5 }, () => emptyRow(kind));
  return {
    title: template.title,
    fileName: `${template.name}-mall.pdf`,
    fields: section('fields'),
    goods: { head: template.columns, rows: goods },
    notes: section('notes'),
    signatures: template.signatures,
  };
}
