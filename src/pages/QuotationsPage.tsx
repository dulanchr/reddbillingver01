import { useState } from 'react';
import type { AppData, Quotation } from '../domain/types';
import type { Update } from '../lib/store';
import { lkr, niceDate } from '../lib/format';
import { Confirm } from '../components/ui';
import { QuotationSheet } from '../components/QuotationSheet';

export function QuotationsPage({ data, update, openId, setOpenId, onDownload, onNew }: {
  data: AppData; update: Update; openId: string | null; setOpenId: (id: string | null) => void;
  onDownload: (q: Quotation) => void; onNew: () => void;
}) {
  const [deleting, setDeleting] = useState<Quotation | null>(null);
  const open = data.quotations.find((q) => q.id === openId);

  if (open) {
    const profit = open.total - open.internalCost;
    return (
      <div className="mx-auto max-w-3xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button type="button" className="btn-link" onClick={() => setOpenId(null)}>← All invoices</button>
          <div className="flex gap-2">
            <button type="button" className="btn" onClick={() => setDeleting(open)}>Delete</button>
            <button type="button" className="btn btn-primary" onClick={() => onDownload(open)}>Download PDF</button>
          </div>
        </div>
        <p className="panel p-3 text-sm">
          <span className="text-muted">Only you see this. Cost when saved:</span> <strong>{lkr(open.internalCost)}</strong>
          <span className="text-muted">. Profit:</span> <strong className={profit < 0 ? 'text-bad' : 'text-good'}>{lkr(profit)}</strong>
          {open.missingCosts > 0 && <span className="text-warn"> ({open.missingCosts} items had no cost)</span>}
        </p>
        <QuotationSheet q={open} />
        {deleting && <Confirm title="Delete invoice?" action="Delete" message={`${deleting.number} for ${deleting.client.name} will be permanently deleted.`}
          onConfirm={() => { update((d) => ({ ...d, quotations: d.quotations.filter((q) => q.id !== deleting.id) })); setOpenId(null); }}
          onClose={() => setDeleting(null)} />}
      </div>
    );
  }

  return (
    <section className="panel">
      <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h2 className="font-display text-lg font-semibold">Saved invoices</h2>
        <button type="button" className="btn btn-primary" onClick={onNew}>New invoice</button>
      </header>
      {data.quotations.length === 0 ? (
        <p className="px-4 py-8 text-sm text-muted">No invoices yet. Each one you save keeps its own copy of the package, so later price changes leave it as it was.</p>
      ) : (
        <ul className="divide-y divide-line">
          {data.quotations.map((q) => (
            <li key={q.id}>
              <button type="button" onClick={() => setOpenId(q.id)} className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left hover:bg-paper">
                <span className="min-w-0 break-words">
                  <span className="block text-sm font-bold">{q.client.name}</span>
                  <span className="block text-xs text-muted">
                    {q.number} · {q.lines.map((l) => `${l.packageName}, Grade ${l.grade}`).join(' + ')}
                    {q.discount > 0 && ` · ${+q.discountPercent.toFixed(2)}% off`} · {niceDate(q.issuedOn)}
                  </span>
                </span>
                <span className="text-sm font-bold tabular-nums">{lkr(q.total)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
