import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Quotation } from '../domain/types';
import { serviceById } from '../domain/services';
import { lkr, niceDate } from './format';
import { hexToRgb, readableOnWhite, textOn, tint, type RGB } from './color';

/** The built-in PDF fonts only cover Latin characters. */
export const unprintable = (text: string) => /[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF‘’“”–—•…]/.test(text);

const imageFormat = (dataUrl: string) => {
  const m = /^data:image\/(png|jpe?g)/i.exec(dataUrl);
  return m ? m[1].toUpperCase().replace('JPG', 'JPEG') : null;
};

export function quotationPdf(q: Quotation): Blob {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 16;
  const fill = hexToRgb(q.business.brandColor);
  const brand = readableOnWhite(fill);
  const onFill = textOn(fill);
  const soft = tint(fill, 0.92);
  const ink: RGB = [35, 29, 40];
  const grey: RGB = [108, 99, 116];
  const rule: RGB = [224, 220, 228];
  const TOP = 20;
  const BOTTOM = 24;
  let y = 0;

  const font = (size: number, bold = false, color: RGB = ink) =>
    doc.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).setTextColor(...color);
  const text = (s: string, x: number, yy: number, size = 10, color = ink, bold = false, align: 'left' | 'right' = 'left') => {
    font(size, bold, color);
    doc.text(s, x, yy, { align });
  };
  const room = (needed: number) => { if (y + needed > H - BOTTOM) { doc.addPage(); y = TOP; } };
  /** Wrapped paragraph that moves to a new page when needed. */
  const para = (s: string, x: number, width: number, size = 10, color = ink, bold = false) => {
    font(size, bold, color);
    for (const line of doc.splitTextToSize(s, width) as string[]) {
      room(size * 0.5);
      text(line, x, y, size, color, bold);
      y += size * 0.45;
    }
  };

  // Header band
  doc.setFillColor(...fill).rect(0, 0, W, 4, 'F');
  y = 14;
  let textX = M;
  const fmt = q.business.logo ? imageFormat(q.business.logo) : null;
  let logoBottom = y;
  if (fmt) {
    try {
      const p = doc.getImageProperties(q.business.logo);
      const scale = Math.min(42 / p.width, 24 / p.height);
      const w = p.width * scale;
      const h = p.height * scale;
      doc.addImage(q.business.logo, fmt, M, y, w, h);
      textX = M + w + 6;
      logoBottom = y + h;
    } catch { /* unreadable image: leave it out */ }
  }

  text('INVOICE', W - M, y + 6, 20, brand, true, 'right');
  text(q.number, W - M, y + 12.5, 10, ink, true, 'right');
  text(`Issued ${niceDate(q.issuedOn)}`, W - M, y + 17.5, 9, grey, false, 'right');
  if (q.validUntil) text(`Due date ${niceDate(q.validUntil)}`, W - M, y + 22, 9, grey, false, 'right');

  const nameWidth = W - M - 58 - textX;
  y += 5;
  para(q.business.name, textX, nameWidth, 15, ink, true);
  if (q.business.tagline) para(q.business.tagline, textX, nameWidth, 9, brand);
  y += 1;
  for (const line of [q.business.address, [q.business.phone, q.business.email].filter(Boolean).join('   '), q.business.website]) {
    if (line) para(line, textX, nameWidth, 8.5, grey);
  }
  y = Math.max(y, logoBottom, 40) + 6;

  // Client panel
  const clientLines = [
    q.client.phone,
    q.client.eventDate && `Event date: ${niceDate(q.client.eventDate)}`,
    q.client.venue && `Venue: ${q.client.venue}`,
  ].filter(Boolean) as string[];
  const panelH = 14 + clientLines.length * 4.6;
  doc.setFillColor(...soft).roundedRect(M, y, W - 2 * M, panelH, 2, 2, 'F');
  doc.setFillColor(...fill).rect(M, y, 1.4, panelH, 'F');
  text('BILL TO', M + 6, y + 6, 7.5, brand, true);
  text(q.client.name, M + 6, y + 11.5, 12, ink, true);
  clientLines.forEach((l, n) => text(l, M + 6, y + 16.5 + n * 4.6, 9, grey));
  text(serviceById(q.serviceId).documentTitle, W - M - 5, y + 6, 7.5, grey, false, 'right');
  y += panelH + 9;

  // Packages
  for (const line of q.lines) {
    room(30);
    text(`${line.packageName}`, M, y, 13, brand, true);
    text(lkr(line.price), W - M, y, 12, ink, true, 'right');
    y += 5;
    text(`Grade ${line.grade}`, M, y, 9, grey);
    y += 3;
    if (line.features.length === 0) { y += 6; continue; }
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M, top: TOP, bottom: BOTTOM },
      head: [['Included', 'Specification', 'Qty']],
      body: line.features.map((f) => [
        f.description ? `${f.name}\n${f.description}` : f.name,
        f.spec,
        String(f.quantity),
      ]),
      theme: 'plain',
      styles: { font: 'helvetica', fontSize: 9.5, textColor: ink, cellPadding: 2.3, lineColor: rule, lineWidth: { bottom: 0.2 } },
      headStyles: { fillColor: soft, textColor: brand, fontStyle: 'bold', fontSize: 8.5 },
      columnStyles: { 1: { cellWidth: 48 }, 2: { cellWidth: 16, halign: 'right' } },
      rowPageBreak: 'avoid',
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;
  }

  // Totals
  const boxW = 82;
  const boxX = W - M - boxW;
  const hasDiscount = q.discount > 0;
  const showSubtotal = hasDiscount || q.lines.length > 1;
  room((showSubtotal ? 7 : 0) + (hasDiscount ? 7 : 0) + 18);
  if (showSubtotal) {
    text('Subtotal', boxX, y, 10, grey);
    text(lkr(q.subtotal), W - M, y, 10, ink, false, 'right');
    y += 7;
  }
  if (hasDiscount) {
    text(`Discount (${+q.discountPercent.toFixed(2)}%)`, boxX, y, 10, grey);
    text(`- ${lkr(q.discount)}`, W - M, y, 10, ink, false, 'right');
    y += 7;
  }
  if (showSubtotal) y -= 3;
  doc.setFillColor(...fill).roundedRect(boxX - 4, y, boxW + 4, 14, 2, 2, 'F');
  text('Total', boxX, y + 9, 11, onFill, true);
  text(lkr(q.total), W - M - 4, y + 9.4, 14, onFill, true, 'right');
  y += 24;

  for (const [title, body] of [['Notes', q.notes], ['Payment details', q.business.paymentDetails], ['Terms', q.business.terms]]) {
    if (!body?.trim()) continue;
    room(14);
    para(title, M, W - 2 * M, 10, brand, true);
    y += 1;
    para(body, M, W - 2 * M, 9, grey);
    y += 5;
  }

  // Footer on every page
  const footer = [q.business.name, q.business.phone, q.business.email, q.business.website].filter(Boolean).join('  ·  ');
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setDrawColor(...rule).setLineWidth(0.2).line(M, H - 14, W - M, H - 14);
    font(7.5, false, grey);
    doc.text((doc.splitTextToSize(footer, W - 2 * M - 40) as string[])[0] ?? '', M, H - 9);
    text(`${q.number}  ·  Page ${p} of ${pages}`, W - M, H - 9, 7.5, grey, false, 'right');
  }
  return doc.output('blob');
}

export const pdfName = (q: Quotation) => {
  const who = q.client.name.replace(/[^A-Za-z0-9]+/g, ' ').trim().slice(0, 40);
  return `Invoice ${q.number}${who ? ` ${who}` : ''}.pdf`;
};
