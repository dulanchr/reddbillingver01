import type { Quotation } from '../domain/types';
import { serviceById } from '../domain/services';
import { lkr, niceDate } from '../lib/format';

/** Client-facing view. Always light, like the printed page. Never shows costs. */
export function QuotationSheet({ q }: { q: Quotation }) {
  return (
    <article className="overflow-hidden rounded-lg border border-line bg-white text-[#231d28] shadow-sm">
      <div className="h-1.5 bg-[#682d5c]" />
      <div className="space-y-6 break-words p-5 sm:p-8">
        <header className="flex flex-wrap justify-between gap-4 border-b border-[#e0dce4] pb-5">
          <div className="min-w-0">
            <p className="font-display text-xl font-semibold">{q.business.name}</p>
            <p className="whitespace-pre-line text-xs text-[#6c6374]">
              {[q.business.address, q.business.phone, q.business.email].filter(Boolean).join('\n')}
            </p>
          </div>
          <div className="text-right text-xs text-[#6c6374]">
            <p className="font-display text-xl font-semibold text-[#682d5c]">Quotation</p>
            <p className="font-semibold text-[#231d28]">{q.number}</p>
            <p>Issued {niceDate(q.issuedOn)}</p>
            {q.validUntil && <p>Valid until {niceDate(q.validUntil)}</p>}
          </div>
        </header>
        <div className="text-sm">
          <p className="text-xs text-[#6c6374]">Prepared for</p>
          <p className="text-base font-bold">{q.client.name || 'Client name'}</p>
          {q.client.phone && <p>{q.client.phone}</p>}
          {q.client.eventDate && <p>Wedding date: {niceDate(q.client.eventDate)}</p>}
          {q.client.venue && <p>Venue: {q.client.venue}</p>}
        </div>
        <div>
          <p className="text-xs text-[#6c6374]">{serviceById(q.serviceId).documentTitle}</p>
          <h3 className="mb-2 font-display text-lg font-semibold text-[#682d5c]">{q.packageName}, Grade {q.grade}</h3>
          <table className="w-full table-fixed text-left text-sm">
            <thead>
              <tr className="bg-[#f4f3f6] text-xs text-[#682d5c]">
                <th className="p-2">Included</th><th className="w-[30%] p-2">Specification</th><th className="w-12 p-2 text-right">Qty</th>
              </tr>
            </thead>
            <tbody>
              {q.features.map((f, n) => (
                <tr key={n} className="border-b border-[#e0dce4] align-top">
                  <td className="p-2">{f.name}{f.description && <span className="block text-xs text-[#6c6374]">{f.description}</span>}</td>
                  <td className="p-2">{f.spec}</td>
                  <td className="p-2 text-right tabular-nums">{f.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#682d5c] px-4 py-3 text-white">
          <span className="text-sm">Package price</span>
          <span className="text-xl font-bold tabular-nums">{lkr(q.price)}</span>
        </div>
        {[['Notes', q.notes], ['Terms', q.business.terms]].map(([title, body]) => body.trim() && (
          <div key={title}>
            <p className="text-sm font-bold text-[#682d5c]">{title}</p>
            <p className="whitespace-pre-line text-xs text-[#6c6374]">{body}</p>
          </div>
        ))}
      </div>
    </article>
  );
}
