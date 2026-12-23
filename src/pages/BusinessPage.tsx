import { useRef, useState } from 'react';
import type { AppData, Business } from '../domain/types';
import { isAppData, Update } from '../lib/store';
import { saveFile } from '../lib/download';
import { isoDate } from '../lib/format';
import { Confirm, Field } from '../components/ui';

export function BusinessPage({ data, update, notify }: { data: AppData; update: Update; notify: (m: string | null) => void }) {
  const [pending, setPending] = useState<AppData | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<Business>) => update((d) => ({ ...d, business: { ...d.business, ...patch } }));
  const b = data.business;

  const backup = async () => notify(await saveFile(`studio backup ${isoDate()}.json`,
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })));

  const read = async (f: File) => {
    try {
      const parsed = JSON.parse(await f.text());
      if (!isAppData(parsed)) throw new Error('shape');
      setPending(parsed);
    } catch {
      notify('That file is not a backup from this app. Choose a .json backup file.');
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="panel space-y-3 p-4">
        <h2 className="font-display text-lg font-semibold">Business details</h2>
        <p className="text-xs text-muted">Printed on new quotations. Saved automatically.</p>
        <Field label="Business name"><input className="field" value={b.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Phone"><input className="field" value={b.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
          <Field label="Email"><input className="field" value={b.email} onChange={(e) => set({ email: e.target.value })} /></Field>
        </div>
        <Field label="Address"><input className="field" value={b.address} onChange={(e) => set({ address: e.target.value })} /></Field>
        <Field label="Terms (payment, deposit, delivery time)"><textarea className="field" rows={4} value={b.terms} onChange={(e) => set({ terms: e.target.value })} /></Field>
      </section>
      <section className="panel space-y-3 p-4">
        <h2 className="font-display text-lg font-semibold">Backup</h2>
        <p className="text-sm text-muted">Your data is stored only in this browser. Download a backup regularly, and use it to move to another device.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={backup}>Download backup</button>
          <button type="button" className="btn" onClick={() => file.current?.click()}>Restore from backup</button>
          <input ref={file} type="file" accept=".json,application/json" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) read(f); e.target.value = ''; }} />
        </div>
      </section>
      {pending && <Confirm title="Replace all data?" action="Restore"
        message={`Your current packages, quotations and business details will be replaced with the backup (${pending.quotations.length} quotations).`}
        onConfirm={() => { update(() => pending); notify('Backup restored'); }} onClose={() => setPending(null)} />}
    </div>
  );
}
