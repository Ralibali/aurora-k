import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { pdfSafe } from '@/features/transport-document/transport-document';

export type TemplateDocument = {
  title: string;
  fileName: string;
  /** Label and value. An empty value leaves room to write by hand. */
  fields: [string, string][];
  goods: { head: string[]; rows: string[][] };
  notes: [string, string][];
  signatures: string[];
};

const MARGIN = 14;

function lastY(doc: jsPDF) {
  return (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
}

/** Runs in the browser. Nothing the visitor writes is sent anywhere. */
export function createTemplatePdf(data: TemplateDocument) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const grid = {
    theme: 'grid' as const,
    margin: { left: MARGIN, right: MARGIN, bottom: 18 },
    styles: { font: 'helvetica', fontSize: 10, cellPadding: 2, textColor: 20, lineColor: 120, lineWidth: 0.2, overflow: 'linebreak' as const },
    headStyles: { fillColor: [235, 238, 243] as [number, number, number], textColor: 20, fontStyle: 'bold' as const },
    rowPageBreak: 'avoid' as const,
  };
  const labelled = (rows: [string, string][], startY: number, minCellHeight: number) => autoTable(doc, {
    ...grid,
    startY,
    body: rows.map(row => row.map(pdfSafe)),
    columnStyles: { 0: { cellWidth: 64, fillColor: [245, 247, 250] }, 1: { minCellHeight } },
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(pdfSafe(data.title), MARGIN, 20);
  labelled(data.fields, 26, 8);
  autoTable(doc, {
    ...grid,
    startY: lastY(doc) + 4,
    head: [data.goods.head.map(pdfSafe)],
    body: data.goods.rows.map(row => row.map(pdfSafe)),
    bodyStyles: { minCellHeight: 9 },
  });
  labelled(data.notes, lastY(doc) + 4, 12);
  autoTable(doc, {
    ...grid,
    startY: lastY(doc) + 4,
    head: [data.signatures.map(pdfSafe)],
    body: [data.signatures.map(() => 'Ort och datum:\n\n\nUnderskrift:\n\n\nNamnförtydligande:\n\n')],
    bodyStyles: { minCellHeight: 30, fontSize: 9 },
    pageBreak: 'avoid',
  });
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(110);
    doc.text(`Mall från auroratransport.se${pages > 1 ? ` · Sida ${page} av ${pages}` : ''}`, MARGIN, 288);
  }
  return doc;
}
