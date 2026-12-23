import type { AppData, Client, GradeId, Quotation, QuoteDraft } from '../domain/types';
import { GRADE_IDS } from '../domain/types';
import { buildQuotation } from '../domain/calc';
import { unprintable } from '../lib/pdf';
import { daysFromNow, lkr } from '../lib/format';
import { Field } from '../components/ui';
import { QuotationSheet } from '../components/QuotationSheet';

export const emptyDraft = (packageId: string, grade: GradeId): QuoteDraft => ({
  packageId, grade, client: { name: '', phone: '', eventDate: '', venue: '' },
  validUntil: daysFromNow(30), notes: '',
});

export function NewQuotePage({ data, draft, setDraft, onSave }: {
  data: AppData; draft: QuoteDraft; setDraft: (d: QuoteDraft) => void;
  onSave: (q: Quotation, download: boolean) => void;
}) {
  const pkg = data.packages.find((p) => p.id === draft.packageId) ?? data.packages[0];
  const quote = buildQuotation(pkg, draft, data.business, data.nextQuoteNumber);
  const client = (patch: Partial<Client>) => setDraft({ ...draft, client: { ...draft.client, ...patch } });
  const ready = quote !== null && draft.client.name.trim() !== '';
  const badText = quote !== null && unprintable(JSON.stringify(quote, (k, v) => (k === 'internalCost' ? undefined : v)).replace(/\\n/g, ' '));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <form className="panel space-y-3 p-4" onSubmit={(e) => { e.preventDefault(); if (ready) onSave(quote, false); }}>
        <h2 className="font-display text-lg font-semibold">New quotation</h2>
        <Field label="Package">
          <select className="field" value={pkg.id} onChange={(e) => setDraft({ ...draft, packageId: e.target.value })}>
            {data.packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
        <Field label="Grade">
          <select className="field" value={draft.grade} onChange={(e) => setDraft({ ...draft, grade: e.target.value as GradeId })}>
            {GRADE_IDS.map((g) => {
              const price = pkg.grades[g].price;
              return <option key={g} value={g}>Grade {g} ({price === null ? 'no price set' : lkr(price)})</option>;
            })}
          </select>
        </Field>
        <Field label="Client name"><input className="field" value={draft.client.name} onChange={(e) => client({ name: e.target.value })} placeholder="e.g. Nimali and Kasun" /></Field>
        <Field label="Phone (optional)"><input className="field" type="tel" value={draft.client.phone} onChange={(e) => client({ phone: e.target.value })} /></Field>
        <Field label="Wedding date (optional)"><input className="field" type="date" value={draft.client.eventDate} onChange={(e) => client({ eventDate: e.target.value })} /></Field>
        <Field label="Venue (optional)"><input className="field" value={draft.client.venue} onChange={(e) => client({ venue: e.target.value })} /></Field>
        <Field label="Valid until"><input className="field" type="date" value={draft.validUntil} onChange={(e) => setDraft({ ...draft, validUntil: e.target.value })} /></Field>
        <Field label="Notes to client (optional)"><textarea className="field" rows={3} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></Field>
        {badText && <p className="text-xs text-warn">Some characters (for example Sinhala, Tamil or emoji) will not print correctly in the PDF. Please use English letters.</p>}
        <button type="button" className="btn btn-primary w-full" disabled={!ready} onClick={() => quote && onSave(quote, true)}>Save and download PDF</button>
        <button type="submit" className="btn w-full" disabled={!ready}>Save only</button>
        {!ready && <p className="text-xs text-muted">{quote ? 'Enter the client name to save.' : `Set a price for Grade ${draft.grade} on the Packages tab first.`}</p>}
      </form>
      <div className="min-w-0">
        <p className="mb-2 text-xs font-semibold text-muted">Preview</p>
        {quote ? <QuotationSheet q={quote} />
          : <p className="panel p-6 text-sm text-muted">Grade {draft.grade} has no selling price yet.</p>}
      </div>
    </div>
  );
}
