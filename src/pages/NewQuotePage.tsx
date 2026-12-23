import { useState } from 'react';
import type { AppData, Client, DraftLine, GradeId, Quotation, QuoteDraft } from '../domain/types';
import { GRADE_IDS } from '../domain/types';
import { buildQuotation } from '../domain/calc';
import { unprintable } from '../lib/pdf';
import { daysFromNow, lkr } from '../lib/format';
import { Field } from '../components/ui';
import { QuotationSheet } from '../components/QuotationSheet';

export const emptyDraft = (packageId: string, grade: GradeId): QuoteDraft => ({
  lines: [{ packageId, grade }], discountPercent: null,
  client: { name: '', phone: '', eventDate: '', venue: '' },
  validUntil: daysFromNow(30), notes: '',
});

/** A percentage from 0 to 100 with up to two decimals. */
function PercentInput({ value, onChange }: { value: number | null; onChange: (n: number | null) => void }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <div className="relative">
      <input className="field pr-8 tabular-nums" inputMode="decimal" placeholder="0" aria-label="Discount percentage"
        value={text ?? (value === null ? '' : String(value))}
        onFocus={() => setText(value === null ? '' : String(value))}
        onBlur={() => setText(null)}
        onChange={(e) => {
          const t = e.target.value.trim();
          if (!/^\d{0,3}(\.\d{0,2})?$/.test(t) || Number(t) > 100) return;
          setText(t);
          onChange(t === '' || t === '.' ? null : Number(t));
        }} />
      <span className="pointer-events-none absolute right-3 top-2 text-sm text-muted">%</span>
    </div>
  );
}

export function NewQuotePage({ data, draft, setDraft, onSave }: {
  data: AppData; draft: QuoteDraft; setDraft: (d: QuoteDraft) => void;
  onSave: (q: Quotation, download: boolean) => void;
}) {
  const quote = buildQuotation(data.packages, data.costItems, draft, data.business, data.nextQuoteNumber);
  const client = (patch: Partial<Client>) => setDraft({ ...draft, client: { ...draft.client, ...patch } });
  const setLine = (n: number, patch: Partial<DraftLine>) =>
    setDraft({ ...draft, lines: draft.lines.map((l, i) => (i === n ? { ...l, ...patch } : l)) });
  const ready = quote !== null && draft.client.name.trim() !== '';
  const badText = quote !== null && unprintable(JSON.stringify(quote, (k, v) => (k === 'logo' ? undefined : v)).replace(/\\n/g, ' '));
  const unpriced = draft.lines.find((l) => data.packages.find((p) => p.id === l.packageId)?.grades[l.grade].price == null);
  const profit = quote && quote.total - quote.internalCost;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <form className="panel space-y-3 p-4" onSubmit={(e) => { e.preventDefault(); if (ready) onSave(quote, false); }}>
        <h2 className="font-display text-lg font-semibold">New invoice</h2>

        <fieldset className="space-y-2">
          <legend className="label">Packages</legend>
          {draft.lines.map((l, n) => {
            const pkg = data.packages.find((p) => p.id === l.packageId) ?? data.packages[0];
            return (
              <div key={n} className="flex items-start gap-2 rounded-lg border border-line p-2">
                <div className="min-w-0 flex-1 space-y-2">
                  <select className="field" aria-label={`Package ${n + 1}`} value={pkg.id} onChange={(e) => setLine(n, { packageId: e.target.value })}>
                    {data.packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <select className="field" aria-label={`Grade for package ${n + 1}`} value={l.grade} onChange={(e) => setLine(n, { grade: e.target.value as GradeId })}>
                    {GRADE_IDS.map((g) => {
                      const price = pkg.grades[g].price;
                      return <option key={g} value={g}>Grade {g} ({price === null ? 'no price set' : lkr(price)})</option>;
                    })}
                  </select>
                </div>
                {draft.lines.length > 1 && (
                  <button type="button" className="btn-link mt-2 !text-bad" aria-label={`Remove package ${n + 1}`}
                    onClick={() => setDraft({ ...draft, lines: draft.lines.filter((_, i) => i !== n) })}>Remove</button>
                )}
              </div>
            );
          })}
          <button type="button" className="btn w-full"
            onClick={() => setDraft({ ...draft, lines: [...draft.lines, { packageId: data.packages[0].id, grade: 'A' }] })}>
            Add another package
          </button>
        </fieldset>

        <Field label="Discount (optional)"><PercentInput value={draft.discountPercent} onChange={(discountPercent) => setDraft({ ...draft, discountPercent })} /></Field>
        {quote && (
          <dl className="space-y-1 rounded-lg bg-paper p-3 text-sm">
            <div className="flex justify-between gap-2"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{lkr(quote.subtotal)}</dd></div>
            {quote.discount > 0 && <div className="flex justify-between gap-2"><dt className="text-muted">Discount</dt><dd className="tabular-nums">- {lkr(quote.discount)}</dd></div>}
            <div className="flex justify-between gap-2 font-bold"><dt>Total</dt><dd className="tabular-nums">{lkr(quote.total)}</dd></div>
            <div className="flex justify-between gap-2 border-t border-line pt-1 text-xs">
              <dt className="text-muted">Your profit (not printed)</dt>
              <dd className={`font-semibold tabular-nums ${profit! < 0 ? 'text-bad' : 'text-good'}`}>{lkr(profit!)}</dd>
            </div>
            {quote.missingCosts > 0 && <p className="text-xs text-warn">{quote.missingCosts} items have no cost yet, so the real profit is probably lower.</p>}
          </dl>
        )}

        <Field label="Client name"><input className="field" value={draft.client.name} onChange={(e) => client({ name: e.target.value })} placeholder="e.g. Nimali and Kasun" /></Field>
        <Field label="Phone (optional)"><input className="field" type="tel" value={draft.client.phone} onChange={(e) => client({ phone: e.target.value })} /></Field>
        <Field label="Event date (optional)"><input className="field" type="date" value={draft.client.eventDate} onChange={(e) => client({ eventDate: e.target.value })} /></Field>
        <Field label="Venue (optional)"><input className="field" value={draft.client.venue} onChange={(e) => client({ venue: e.target.value })} /></Field>
        <Field label="Due date"><input className="field" type="date" value={draft.validUntil} onChange={(e) => setDraft({ ...draft, validUntil: e.target.value })} /></Field>
        <Field label="Notes to client (optional)"><textarea className="field" rows={3} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></Field>
        {badText && <p className="text-xs text-warn">Some characters (for example Sinhala, Tamil or emoji) will not print correctly in the PDF. Please use English letters.</p>}
        <button type="button" className="btn btn-primary w-full" disabled={!ready} onClick={() => quote && onSave(quote, true)}>Save and download PDF</button>
        <button type="submit" className="btn w-full" disabled={!ready}>Save only</button>
        {!ready && <p className="text-xs text-muted">{quote ? 'Enter the client name to save.' : `Set a price for Grade ${unpriced?.grade ?? ''} on the Packages tab first.`}</p>}
      </form>
      <div className="min-w-0">
        <p className="mb-2 text-xs font-semibold text-muted">Preview</p>
        {quote ? <QuotationSheet q={quote} />
          : <p className="panel p-6 text-sm text-muted">One of the chosen grades has no selling price yet.</p>}
      </div>
    </div>
  );
}
