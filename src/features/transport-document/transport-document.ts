import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { shipmentFromRow, type ShipmentDetails } from '@/features/shipment/shipment';
import { formatMinutes, formatWaitingPeriod, reasonLabels, stopKindLabels, waitingDurationMinutes, type WaitingTime } from '@/features/waiting-time/waiting-time';

// Printable consignment note (fraktsedel) built from the registered assignment.
// It documents what Aurora Transport knows; it is not an ADR transport document.

export type TransportDocumentAssignment = {
  id: string;
  title: string;
  status: string;
  address?: string | null;
  pickup_address?: string | null;
  delivery_address?: string | null;
  scheduled_start: string;
  scheduled_end?: string | null;
  actual_start?: string | null;
  actual_stop?: string | null;
  instructions?: string | null;
  service_type?: string | null;
  signature_url?: string | null;
  consignment_photo_url?: string | null;
  customer?: { name?: string | null; org_number?: string | null } | null;
  driver?: { full_name?: string | null } | null;
  vehicle?: { name?: string | null; registration_number?: string | null } | null;
};

export type TransportDocumentCompany = {
  company_name?: string | null;
  org_number?: string | null;
  address?: string | null;
  zip_city?: string | null;
  phone?: string | null;
  email?: string | null;
} | null;

export type TransportDocument = {
  number: string;
  date: string;
  status: string;
  title: string;
  company: { name: string; lines: string[] };
  customer: { name: string; orgNumber: string | null };
  reference: string | null;
  sender: { address: string; contact: string | null };
  receiver: { address: string; contact: string | null };
  goods: { description: string; packages: string; pallets: string; weight: string; volume: string; loadingMeters: string };
  dangerousGoods: string | null;
  times: { plannedStart: string; plannedEnd: string; actualStart: string; actualEnd: string };
  driver: string | null;
  vehicle: string | null;
  waits: { stop: string; reason: string; period: string; duration: string }[];
  instructions: string | null;
  signature: { image: string | null; recorded: boolean; signedAt: string | null };
  photoRecorded: boolean;
  generatedAt: string;
};

const statusText: Record<string, string> = {
  pending: 'Planerad', unassigned: 'Ej tilldelad', active: 'Pågår', delayed: 'Försenad', completed: 'Levererad', cancelled: 'Avbokad',
};

const stockholm = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});

export function formatStockholm(iso: string | null | undefined) {
  if (!iso) return '–';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '–' : stockholm.format(date).replace(',', '');
}

export const documentNumber = (id: string) => id.slice(0, 8).toUpperCase();

const amount = (value: number | null, decimals: number) =>
  value === null ? '–' : value.toLocaleString('sv-SE', { maximumFractionDigits: decimals });

// Characters outside Windows-1252 cannot be drawn with the built-in PDF fonts.
const CP1252_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
export function pdfSafe(value: string) {
  return value
    .replace(/[\u2192\u21d2\u2794\u27f6]/g, '->')
    .replace(/[\u2190\u21d0]/g, '<-')
    .replace(/[\u2000-\u200b\u202f\u205f]/g, ' ')
    .replace(/[^\n\r\t\u0020-\u00ff]/gu, character => (CP1252_EXTRA.includes(character) ? character : '?'));
}

export function buildTransportDocument(
  assignment: TransportDocumentAssignment,
  options: { company: TransportDocumentCompany; waits?: WaitingTime[]; signatureImage?: string | null; generatedAt?: Date; shipment?: ShipmentDetails },
): TransportDocument {
  const shipment = options.shipment ?? shipmentFromRow(assignment);
  const company = options.company ?? {};
  const pickup = assignment.pickup_address || assignment.address || '–';
  const delivery = assignment.delivery_address || (assignment.pickup_address ? '–' : '–');
  const vehicle = [assignment.vehicle?.registration_number, assignment.vehicle?.name].filter(Boolean).join(' · ');
  const waits = [...(options.waits ?? [])]
    .filter(wait => wait.assignment_id === assignment.id)
    .sort((a, b) => Date.parse(a.started_at) - Date.parse(b.started_at));
  return {
    number: documentNumber(assignment.id),
    date: formatStockholm(assignment.scheduled_start).slice(0, 10),
    status: statusText[assignment.status] ?? assignment.status,
    title: [assignment.service_type, assignment.title].filter(Boolean).filter((value, index, all) => all.indexOf(value) === index).join(' – '),
    company: {
      name: company.company_name?.trim() || 'Transportör',
      lines: [
        company.address, company.zip_city, company.phone, company.email,
        company.org_number ? `Org.nr ${company.org_number}` : null,
      ].filter((line): line is string => Boolean(line && line.trim())),
    },
    customer: { name: assignment.customer?.name?.trim() || '–', orgNumber: assignment.customer?.org_number?.trim() || null },
    reference: shipment.customer_reference,
    sender: { address: pickup, contact: shipment.pickup_contact },
    receiver: { address: delivery, contact: shipment.delivery_contact },
    goods: {
      description: shipment.goods_description ?? '–',
      packages: amount(shipment.package_count, 0),
      pallets: amount(shipment.pallet_places, 1),
      weight: amount(shipment.weight_kg, 1),
      volume: amount(shipment.volume_m3, 2),
      loadingMeters: amount(shipment.loading_meters, 1),
    },
    dangerousGoods: shipment.dangerous_goods ? (shipment.dangerous_goods_note ?? 'Uppgifter saknas') : null,
    times: {
      plannedStart: formatStockholm(assignment.scheduled_start),
      plannedEnd: formatStockholm(assignment.scheduled_end),
      actualStart: formatStockholm(assignment.actual_start),
      actualEnd: formatStockholm(assignment.actual_stop),
    },
    driver: assignment.driver?.full_name?.trim() || null,
    vehicle: vehicle || null,
    waits: waits.map(wait => ({
      stop: stopKindLabels[wait.stop_kind] ?? wait.stop_kind,
      reason: reasonLabels[wait.reason] ?? wait.reason,
      period: formatWaitingPeriod(wait),
      duration: wait.ended_at ? formatMinutes(waitingDurationMinutes(wait)) : 'pågår',
    })),
    instructions: assignment.instructions?.trim() || null,
    signature: {
      image: options.signatureImage ?? null,
      recorded: Boolean(assignment.signature_url?.trim()),
      signedAt: assignment.signature_url ? formatStockholm(assignment.actual_stop) : null,
    },
    photoRecorded: Boolean(assignment.consignment_photo_url?.trim()),
    generatedAt: formatStockholm((options.generatedAt ?? new Date()).toISOString()),
  };
}

const BRAND: [number, number, number] = [30, 58, 95];
const MUTED: [number, number, number] = [110, 110, 110];
const TEXT: [number, number, number] = [35, 35, 35];
const MARGIN = 15;

type Doc = jsPDF & { lastAutoTable?: { finalY: number } };

function label(doc: jsPDF, text: string, x: number, y: number) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(pdfSafe(text.toUpperCase()), x, y);
}

function ensureSpace(doc: jsPDF, y: number, needed: number) {
  if (y + needed <= doc.internal.pageSize.getHeight() - 18) return y;
  doc.addPage();
  return 20;
}

/** Two bordered boxes side by side; returns the y below them. */
function boxPair(doc: jsPDF, y: number, left: { title: string; lines: string[]; strong?: string }, right: { title: string; lines: string[]; strong?: string }) {
  const width = (doc.internal.pageSize.getWidth() - MARGIN * 2 - 6) / 2;
  const content = (box: typeof left) => {
    doc.setFontSize(10);
    const strong = box.strong ? doc.splitTextToSize(pdfSafe(box.strong), width - 8).slice(0, 4) as string[] : [];
    doc.setFontSize(8.5);
    const lines = box.lines.flatMap(line => doc.splitTextToSize(pdfSafe(line), width - 8) as string[]).slice(0, 6);
    return { strong, lines };
  };
  const leftContent = content(left);
  const rightContent = content(right);
  const height = 10 + Math.max(
    leftContent.strong.length * 4.6 + leftContent.lines.length * 4,
    rightContent.strong.length * 4.6 + rightContent.lines.length * 4,
  ) + 3;
  y = ensureSpace(doc, y, height);
  [[left, leftContent, MARGIN], [right, rightContent, MARGIN + width + 6]].forEach(([box, body, x]) => {
    const { title } = box as typeof left;
    const { strong, lines } = body as ReturnType<typeof content>;
    const left0 = x as number;
    doc.setDrawColor(215, 220, 228);
    doc.setLineWidth(0.3);
    doc.roundedRect(left0, y, width, height, 1.5, 1.5, 'S');
    label(doc, title, left0 + 4, y + 5.5);
    let lineY = y + 11;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...TEXT);
    strong.forEach(line => { doc.text(line, left0 + 4, lineY); lineY += 4.6; });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(70, 70, 70);
    lines.forEach(line => { doc.text(line, left0 + 4, lineY); lineY += 4; });
  });
  return y + height + 5;
}

function imageFormat(dataUrl: string) {
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  return null;
}

function renderPage(doc: Doc, data: TransportDocument) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const right = pageWidth - MARGIN;

  doc.setFillColor(...BRAND);
  doc.rect(0, 0, pageWidth, 4, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...BRAND);
  doc.text(pdfSafe(data.company.name), MARGIN, 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  data.company.lines.slice(0, 5).forEach((line, index) => doc.text(pdfSafe(line), MARGIN, 21.5 + index * 3.8));

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...BRAND);
  doc.text('FRAKTSEDEL', right, 16, { align: 'right' });
  const meta: [string, string][] = [
    ['Nr', data.number],
    ['Datum', data.date],
    ...(data.reference ? [['Kundens referens', data.reference] as [string, string]] : []),
    ['Status', data.status],
  ];
  meta.forEach(([key, value], index) => {
    const y = 22 + index * 4.6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text(pdfSafe(key), right - 62, y);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...TEXT);
    doc.text(pdfSafe(value), right, y, { align: 'right', maxWidth: 46 });
  });

  let y = Math.max(22 + data.company.lines.slice(0, 5).length * 3.8, 22 + meta.length * 4.6) + 2;
  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.4);
  doc.line(MARGIN, y, right, y);
  y += 4;
  if (data.title) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...TEXT);
    const titleLines = doc.splitTextToSize(pdfSafe(data.title), right - MARGIN).slice(0, 2) as string[];
    titleLines.forEach(line => { y += 4.8; doc.text(line, MARGIN, y); });
    y += 4;
  }

  y = boxPair(doc, y,
    { title: 'Avsändare / hämtning', strong: data.sender.address, lines: data.sender.contact ? [`Kontakt: ${data.sender.contact}`] : [] },
    { title: 'Mottagare / leverans', strong: data.receiver.address, lines: data.receiver.contact ? [`Kontakt: ${data.receiver.contact}`] : [] },
  );
  y = boxPair(doc, y,
    { title: 'Uppdragsgivare', strong: data.customer.name, lines: data.customer.orgNumber ? [`Org.nr ${data.customer.orgNumber}`] : [] },
    { title: 'Transport', strong: data.driver ? `Förare: ${data.driver}` : 'Förare: –', lines: [`Fordon: ${data.vehicle ?? '–'}`, `Transportör: ${data.company.name}`] },
  );

  const table = (head: string[], body: string[][], columnStyles: Record<number, { halign?: 'left' | 'right' | 'center'; cellWidth?: number }> = {}) => {
    autoTable(doc, {
      startY: y,
      head: [head.map(pdfSafe)],
      body: body.map(row => row.map(pdfSafe)),
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2.4, textColor: TEXT, lineColor: [225, 229, 235], lineWidth: 0.2 },
      headStyles: { fillColor: BRAND, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      columnStyles,
      margin: { left: MARGIN, right: MARGIN },
    });
    y = (doc.lastAutoTable?.finalY ?? y) + 5;
  };

  table(['Gods', 'Kolli', 'Pallplatser', 'Vikt, kg', 'Volym, m3', 'Flakmeter'], [[
    data.goods.description, data.goods.packages, data.goods.pallets, data.goods.weight, data.goods.volume, data.goods.loadingMeters,
  ]], { 1: { halign: 'right', cellWidth: 16 }, 2: { halign: 'right', cellWidth: 22 }, 3: { halign: 'right', cellWidth: 20 }, 4: { halign: 'right', cellWidth: 22 }, 5: { halign: 'right', cellWidth: 20 } });

  if (data.dangerousGoods) {
    doc.setFontSize(8.5);
    const lines = doc.splitTextToSize(pdfSafe(data.dangerousGoods), right - MARGIN - 8).slice(0, 6) as string[];
    const height = 16 + lines.length * 4;
    y = ensureSpace(doc, y, height);
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(185, 28, 28);
    doc.setLineWidth(0.6);
    doc.roundedRect(MARGIN, y, right - MARGIN, height, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(153, 27, 27);
    doc.text('FARLIGT GODS (ADR)', MARGIN + 4, y + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...TEXT);
    lines.forEach((line, index) => doc.text(line, MARGIN + 4, y + 11 + index * 4));
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text('Uppgifter enligt avsändarens transporthandling. Kontrollera mot ADR-dokumentationen före transport.', MARGIN + 4, y + height - 3);
    y += height + 5;
  }

  table(['Tider', 'Planerad', 'Faktisk'], [
    ['Start', data.times.plannedStart, data.times.actualStart],
    ['Slut / leverans', data.times.plannedEnd, data.times.actualEnd],
  ], { 0: { cellWidth: 40 } });

  if (data.waits.length) {
    table(['Väntetid', 'Orsak', 'Period', 'Längd'], data.waits.map(wait => [wait.stop, wait.reason, wait.period, wait.duration]), { 3: { halign: 'right', cellWidth: 24 } });
  }

  if (data.instructions) {
    doc.setFontSize(8.5);
    const allLines = doc.splitTextToSize(pdfSafe(data.instructions), right - MARGIN) as string[];
    const lines = allLines.length > 14 ? [...allLines.slice(0, 13), '…'] : allLines;
    y = ensureSpace(doc, y, 8 + lines.length * 4);
    label(doc, 'Instruktioner', MARGIN, y + 2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...TEXT);
    lines.forEach((line, index) => doc.text(line, MARGIN, y + 7 + index * 4));
    y += 9 + lines.length * 4;
  }

  // Receipt and driver boxes.
  const height = 38;
  y = ensureSpace(doc, y, height + 4);
  const width = (right - MARGIN - 6) / 2;
  doc.setDrawColor(215, 220, 228);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGIN, y, width, height, 1.5, 1.5, 'S');
  doc.roundedRect(MARGIN + width + 6, y, width, height, 1.5, 1.5, 'S');
  label(doc, 'Mottagarens kvittens', MARGIN + 4, y + 5.5);
  label(doc, 'Förare', MARGIN + width + 10, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...TEXT);
  const format = data.signature.image ? imageFormat(data.signature.image) : null;
  if (data.signature.image && format) {
    const properties = doc.getImageProperties(data.signature.image);
    const scale = Math.min((width - 8) / properties.width, 22 / properties.height);
    doc.addImage(data.signature.image, format, MARGIN + 4, y + 8, properties.width * scale, properties.height * scale);
    doc.text(pdfSafe(`Kvitterat ${data.signature.signedAt ?? ''}`.trim()), MARGIN + 4, y + height - 3);
  } else if (data.signature.recorded) {
    doc.text(pdfSafe(`Signerat digitalt i förarappen ${data.signature.signedAt ?? ''}`.trim()), MARGIN + 4, y + 14);
  } else {
    doc.setDrawColor(170, 170, 170);
    doc.text('Datum', MARGIN + 4, y + 14); doc.line(MARGIN + 24, y + 14, MARGIN + width - 4, y + 14);
    doc.text('Namnförtydligande', MARGIN + 4, y + 24); doc.line(MARGIN + 34, y + 24, MARGIN + width - 4, y + 24);
    doc.text('Signatur', MARGIN + 4, y + 34); doc.line(MARGIN + 24, y + 34, MARGIN + width - 4, y + 34);
  }
  const driverX = MARGIN + width + 10;
  doc.setTextColor(...TEXT);
  doc.text(pdfSafe(data.driver ?? '–'), driverX, y + 14);
  if (data.photoRecorded) {
    doc.setTextColor(...MUTED);
    doc.text('Leveransfoto finns i Aurora Transport', driverX, y + 20);
  }
  doc.setDrawColor(170, 170, 170);
  doc.setTextColor(...TEXT);
  doc.text('Signatur', driverX, y + 34);
  doc.line(driverX + 20, y + 34, right - 4, y + 34);
}

/** One or more consignment notes in a single PDF, each assignment on its own page. */
export function renderTransportDocuments(documents: TransportDocument[]) {
  if (!documents.length) throw new Error('Välj minst ett uppdrag.');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' }) as Doc;
  const starts: number[] = [];
  documents.forEach((data, index) => {
    if (index > 0) doc.addPage();
    starts.push(doc.getNumberOfPages());
    renderPage(doc, data);
  });
  const total = doc.getNumberOfPages();
  for (let page = 1; page <= total; page += 1) {
    doc.setPage(page);
    const owner = documents[starts.filter(start => start <= page).length - 1];
    const height = doc.internal.pageSize.getHeight();
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTED);
    doc.text(pdfSafe(`Fraktsedel ${owner.number} · skapad ${owner.generatedAt} i Aurora Transport utifrån registrerade uppdragsuppgifter`), MARGIN, height - 8);
    doc.text(`Sida ${page} av ${total}`, doc.internal.pageSize.getWidth() - MARGIN, height - 8, { align: 'right' });
  }
  return doc;
}

/** Fetches an image (signed storage URL or data URL) as a data URL; null when it cannot be read. */
export async function imageDataUrl(url: string, timeoutMs = 8000): Promise<string | null> {
  if (url.startsWith('data:image/')) return url;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    const blob = await response.blob();
    if (!/^image\/(png|jpe?g)$/.test(blob.type)) return null;
    return await new Promise<string | null>(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
