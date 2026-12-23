import type { Quotation } from '../domain/types';
import { serviceById } from '../domain/services';
import { lkr, niceDate } from '../lib/format';
import { hexToRgb, readableOnWhite, rgbToHex, textOn, tint } from '../lib/color';

/** Client-facing view. Always light, like the printed page. Never shows costs. */
export function QuotationSheet({ q }: { q: Quotation }) {
  const fillRgb = hexToRgb(q.business.brandColor);
  const fill = rgbToHex(fillRgb);
  const brand = rgbToHex(readableOnWhite(fillRgb));
  const soft = rgbToHex(tint(fillRgb, 0.92));
  const onFill = rgbToHex(textOn(fillRgb));
  const hasDiscount = q.discount > 0;
  const showSubtotal = hasDiscount || q.lines.length > 1;

  return (
    <article className="overflow-hidden rounded-lg border border-line bg-white text-[#231d28] shadow-sm">
      <div className="h-1.5" style={{ background: fill }} />
      <div className="space-y-6 break-words p-5 sm:p-8">
        <header className="flex flex-wrap justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            {q.business.logo && <img src={q.business.logo} alt="" className="max-h-16 max-w-[8rem] object-contain" />}
            <div className="min-w-0">
              <p className="font-display text-xl font-semibold">{q.business.name}</p>
              {q.business.tagline && <p className="text-xs" style={{ color: brand }}>{q.business.tagline}</p>}
              <p className="mt-1 whitespace-pre-line text-xs text-[#6c6374]">
                {[q.business.address, [q.business.phone, q.business.email].filter(Boolean).join('   '), q.business.website].filter(Boolean).join('\n')}
              </p>
            </div>
          </div>
          <div className="text-right text-xs text-[#6c6374]">
            <p className="font-display text-2xl font-semibold tracking-wide" style={{ color: brand }}>INVOICE</p>
            <p className="font-semibold text-[#231d28]">{q.number}</p>
            <p>Issued {niceDate(q.issuedOn)}</p>
            {q.validUntil && <p>Due date {niceDate(q.validUntil)}</p>}
          </div>
        </header>

        <div className="rounded-lg border-l-4 p-4 text-sm" style={{ background: soft, borderColor: fill }}>
          <p className="text-[0.65rem] font-bold tracking-wider" style={{ color: brand }}>BILL TO</p>
          <p className="text-base font-bold">{q.client.name || 'Client name'}</p>
          <div className="text-xs text-[#6c6374]">
            {q.client.phone && <p>{q.client.phone}</p>}
            {q.client.eventDate && <p>Event date: {niceDate(q.client.eventDate)}</p>}
            {q.client.venue && <p>Venue: {q.client.venue}</p>}
          </div>
        </div>

        <p className="-mb-3 text-xs text-[#6c6374]">{serviceById(q.serviceId).documentTitle}</p>
        {q.lines.map((line, n) => (
          <section key={n}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-semibold" style={{ color: brand }}>
                {line.packageName} <span className="font-sans text-sm font-normal text-[#6c6374]">Grade {line.grade}</span>
              </h3>
              <span className="font-bold tabular-nums">{lkr(line.price)}</span>
            </div>
            {line.features.length > 0 && <table className="w-full table-fixed text-left text-sm">
              <thead>
                <tr className="text-xs" style={{ background: soft, color: brand }}>
                  <th className="p-2">Included</th><th className="w-[30%] p-2">Specification</th><th className="w-12 p-2 text-right">Qty</th>
                </tr>
              </thead>
              <tbody>
                {line.features.map((f, i) => (
                  <tr key={i} className="border-b border-[#e0dce4] align-top">
                    <td className="p-2">{f.name}{f.description && <span className="block text-xs text-[#6c6374]">{f.description}</span>}</td>
                    <td className="p-2">{f.spec}</td>
                    <td className="p-2 text-right tabular-nums">{f.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>}
          </section>
        ))}

        <div className="ml-auto max-w-xs space-y-1 text-sm">
          {showSubtotal && (
            <p className="flex justify-between gap-4"><span className="text-[#6c6374]">Subtotal</span><span className="tabular-nums">{lkr(q.subtotal)}</span></p>
          )}
          {hasDiscount && (
            <p className="flex justify-between gap-4"><span className="text-[#6c6374]">Discount ({+q.discountPercent.toFixed(2)}%)</span><span className="tabular-nums">- {lkr(q.discount)}</span></p>
          )}
          <p className="!mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg px-4 py-3" style={{ background: fill, color: onFill }}>
            <span className="font-semibold">Total</span>
            <span className="text-xl font-bold tabular-nums">{lkr(q.total)}</span>
          </p>
        </div>

        {[['Notes', q.notes], ['Payment details', q.business.paymentDetails], ['Terms', q.business.terms]].map(([title, body]) => body?.trim() && (
          <div key={title}>
            <p className="text-sm font-bold" style={{ color: brand }}>{title}</p>
            <p className="whitespace-pre-line text-xs text-[#6c6374]">{body}</p>
          </div>
        ))}
      </div>
    </article>
  );
}
