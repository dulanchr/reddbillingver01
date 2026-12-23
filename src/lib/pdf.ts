import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Quotation } from '../domain/types';
import { serviceById } from '../domain/services';
import { lkr, niceDate } from './format';

/** The built-in PDF fonts only cover Latin characters. */
export const unprintable = (text: string) => /[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF‘’“”–—•…]/.test(text);

export function quotationPdf(q: Quotation): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 18;
  const brand: [number, number, number] = [104, 45, 92];
  const ink: [number, number, number] = [35, 29, 40];
  const grey: [number, number, number] = [108, 99, 116];
  let y = 22;

  const text = (s: string, x: number, yy: number, size = 10, color = ink, bold = false, align: 'left' | 'right' = 'left') => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...color);
    doc.text(s, x, yy, { align });
  };
  /** Wrapped paragraph that moves to a new page when needed. */
  const para = (s: string, x: number, width: number, size = 10, color = ink, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size);
    for (const line of doc.splitTextToSize(s, width) as string[]) {
      if (y > H - 22) { doc.addPage(); y = 22; }
      text(line, x, y, size, color, bold);
      y += size * 0.5;
    }
  };

  doc.setFillColor(...brand).rect(0, 0, W, 5, 'F');

  text('QUOTATION', W - M, y, 18, brand, true, 'right');
  text(q.number, W - M, y + 7, 10, ink, false, 'right');
  text(`Issued ${niceDate(q.issuedOn)}`, W - M, y + 12, 9, grey, false, 'right');
  if (q.validUntil) text(`Valid until ${niceDate(q.validUntil)}`, W - M, y + 17, 9, grey, false, 'right');

  para(q.business.name, M, 105, 16, ink, true);
  for (const line of [q.business.address, q.business.phone, q.business.email]) {
    if (line) para(line, M, 105, 9, grey);
  }
  y = Math.max(y, 42) + 4;
  doc.setDrawColor(224, 220, 228).line(M, y, W - M, y);
  y += 8;

  text('Prepared for', M, y, 9, grey);
  y += 6;
  para(q.client.name, M, W - 2 * M, 13, ink, true);
  if (q.client.phone) para(q.client.phone, M, W - 2 * M);
  if (q.client.eventDate) para(`Wedding date: ${niceDate(q.client.eventDate)}`, M, W - 2 * M);
  if (q.client.venue) para(`Venue: ${q.client.venue}`, M, W - 2 * M);
  y += 5;

  para(serviceById(q.serviceId).documentTitle, M, W - 2 * M, 9, grey);
  y += 1;
  para(`${q.packageName}, Grade ${q.grade}`, M, W - 2 * M, 13, brand, true);

  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M, top: 22, bottom: 22 },
    head: [['Included', 'Specification', 'Qty']],
    body: q.features.map((f) => [
      f.description ? `${f.name}\n${f.description}` : f.name,
      f.spec,
      String(f.quantity),
    ]),
    theme: 'plain',
    styles: { font: 'helvetica', fontSize: 10, textColor: ink, cellPadding: 2.6, lineColor: [224, 220, 228], lineWidth: { bottom: 0.2 } },
    headStyles: { fillColor: [244, 243, 246], textColor: brand, fontStyle: 'bold' },
    columnStyles: { 1: { cellWidth: 48 }, 2: { cellWidth: 16, halign: 'right' } },
    rowPageBreak: 'avoid',
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  if (y > H - 42) { doc.addPage(); y = 22; }
  doc.setFillColor(...brand).roundedRect(M, y, W - 2 * M, 16, 2, 2, 'F');
  text('Package price', M + 5, y + 10.2, 11, [255, 255, 255]);
  text(lkr(q.price), W - M - 5, y + 10.6, 15, [255, 255, 255], true, 'right');
  y += 26;

  for (const [title, body] of [['Notes', q.notes], ['Terms', q.business.terms]]) {
    if (!body.trim()) continue;
    para(title, M, W - 2 * M, 10, brand, true);
    para(body, M, W - 2 * M, 9, grey);
    y += 4;
  }

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    text(`${q.number}   Page ${p} of ${pages}`, W - M, H - 10, 8, grey, false, 'right');
  }
  return doc.output('blob');
}

export const pdfName = (q: Quotation) => {
  const who = q.client.name.replace(/[^A-Za-z0-9]+/g, ' ').trim().slice(0, 40);
  return `Quotation ${q.number}${who ? ` ${who}` : ''}.pdf`;
};
