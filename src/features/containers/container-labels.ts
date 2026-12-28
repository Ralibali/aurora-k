import jsPDF from 'jspdf';
import qrcode from 'qrcode-generator';
import { PUBLIC_SITE_URL } from '@/lib/constants';
import { pdfSafe } from '@/features/transport-document/transport-document';
import { containerLink, type Container } from './container';

const COLUMNS = 2;
const ROWS = 3;
const WIDTH = 95;
const HEIGHT = 90;
const QR_SIZE = 58;

/** Six labels on each A4 page. The code is drawn as squares, so it stays sharp in any size. */
export function createContainerLabels(containers: Pick<Container, 'id' | 'number'>[], companyName: string) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  containers.forEach((container, index) => {
    const slot = index % (COLUMNS * ROWS);
    if (index && slot === 0) doc.addPage();
    const x = 10 + (slot % COLUMNS) * WIDTH;
    const y = 13.5 + Math.floor(slot / COLUMNS) * HEIGHT;
    doc.setDrawColor(190).setLineWidth(0.2).rect(x, y, WIDTH, HEIGHT);
    // Quality Q reads even when a quarter of the code is dirty or scratched.
    const code = qrcode(0, 'Q');
    code.addData(containerLink(PUBLIC_SITE_URL, container.id));
    code.make();
    const modules = code.getModuleCount();
    const cell = QR_SIZE / modules;
    const left = x + (WIDTH - QR_SIZE) / 2;
    const top = y + 21;
    doc.setFillColor(0, 0, 0);
    for (let row = 0; row < modules; row += 1) {
      for (let column = 0; column < modules; column += 1) {
        if (!code.isDark(row, column)) continue;
        let run = 1;
        while (column + run < modules && code.isDark(row, column + run)) run += 1;
        // The small overlap hides the white lines some printers leave between rows.
        doc.rect(left + column * cell, top + row * cell, run * cell, cell + 0.02, 'F');
        column += run - 1;
      }
    }
    const number = pdfSafe(container.number);
    doc.setTextColor(0).setFont('helvetica', 'bold').setFontSize(30);
    const size = Math.min(30, 30 * (WIDTH - 10) / doc.getTextWidth(number));
    doc.setFontSize(size).text(number, x + WIDTH / 2, y + 14, { align: 'center' });
    doc.setFont('helvetica', 'normal').setFontSize(9);
    doc.text(doc.splitTextToSize(pdfSafe(companyName), WIDTH - 10)[0] ?? '', x + WIDTH / 2, y + 86, { align: 'center' });
  });
  return doc;
}

export function downloadContainerLabels(containers: Pick<Container, 'id' | 'number'>[], companyName: string) {
  const name = containers.length === 1 ? containers[0].number.replace(/[^\p{L}\p{N}_-]+/gu, '-') : 'alla';
  createContainerLabels(containers, companyName).save(`containeretiketter-${name}.pdf`);
}
