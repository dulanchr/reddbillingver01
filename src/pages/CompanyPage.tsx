import { useRef, useState } from 'react';
import type { AppData, Business } from '../domain/types';
import { DEFAULT_BRAND, upgrade, Update } from '../lib/store';
import { saveFile } from '../lib/download';
import { isoDate } from '../lib/format';
import { Confirm, Field } from '../components/ui';

const SWATCHES = ['#682d5c', '#8a1c2b', '#b5651d', '#1f5f4a', '#1d4e89', '#2b2b2b'];

/** Shrinks an image so it fits in browser storage, and returns it as a PNG (or JPEG if still large). */
async function readLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const w0 = img.naturalWidth || 600;
    const h0 = img.naturalHeight || 300;
    const scale = Math.min(1, 800 / w0, 400 / h0);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w0 * scale));
    canvas.height = Math.max(1, Math.round(h0 * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const png = canvas.toDataURL('image/png');
    if (png.length < 700_000) return png;
    const flat = document.createElement('canvas');
    flat.width = canvas.width;
    flat.height = canvas.height;
    const f = flat.getContext('2d')!;
    f.fillStyle = '#ffffff';
    f.fillRect(0, 0, flat.width, flat.height);
    f.drawImage(canvas, 0, 0);
    return flat.toDataURL('image/jpeg', 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function CompanyPage({ data, update, notify }: { data: AppData; update: Update; notify: (m: string | null) => void }) {
  const [pending, setPending] = useState<AppData | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const logoFile = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<Business>) => update((d) => ({ ...d, business: { ...d.business, ...patch } }));
  const b = data.business;

  const backup = async () => notify(await saveFile(`studio backup ${isoDate()}.json`,
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })));

  const read = async (f: File) => {
    try {
      const parsed = upgrade(JSON.parse(await f.text()));
      if (!parsed) throw new Error('shape');
      setPending(parsed);
    } catch {
      notify('That file is not a backup from this app. Choose a .json backup file.');
    }
  };

  const pickLogo = async (f: File) => {
    if (!f.type.startsWith('image/')) return notify('Choose an image file, such as PNG or JPG.');
    try {
      set({ logo: await readLogo(f) });
      notify('Logo updated');
    } catch {
      notify('That image could not be read. Try a PNG or JPG file.');
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <section className="panel space-y-3 p-4">
        <h2 className="font-display text-lg font-semibold">Company details</h2>
        <p className="text-xs text-muted">Printed on new invoices. Saved automatically. Invoices you already saved keep the details they had.</p>
        <Field label="Company name"><input className="field" value={b.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Tagline (optional)"><input className="field" value={b.tagline} onChange={(e) => set({ tagline: e.target.value })} placeholder="e.g. Wedding and event photography" /></Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Phone"><input className="field" value={b.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
          <Field label="Email"><input className="field" type="email" value={b.email} onChange={(e) => set({ email: e.target.value })} /></Field>
          <Field label="Website (optional)"><input className="field" value={b.website} onChange={(e) => set({ website: e.target.value })} placeholder="e.g. www.example.lk" /></Field>
          <Field label="Address"><input className="field" value={b.address} onChange={(e) => set({ address: e.target.value })} /></Field>
        </div>
      </section>

      <section className="panel space-y-4 p-4">
        <h2 className="font-display text-lg font-semibold">Logo and colour</h2>
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid h-24 w-40 place-items-center rounded-lg border border-dashed border-line bg-white p-2">
            {b.logo ? <img src={b.logo} alt="Company logo" className="max-h-full max-w-full object-contain" />
              : <span className="text-xs text-[#6c6374]">No logo</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={() => logoFile.current?.click()}>{b.logo ? 'Change logo' : 'Upload logo'}</button>
            {b.logo && <button type="button" className="btn" onClick={() => set({ logo: '' })}>Remove</button>}
            <input ref={logoFile} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) pickLogo(f); e.target.value = ''; }} />
          </div>
        </div>
        <p className="text-xs text-muted">PNG with a transparent background looks best. Large images are shrunk automatically.</p>
        <div>
          <span className="label">Invoice colour</span>
          <div className="flex flex-wrap items-center gap-2">
            {SWATCHES.map((c) => (
              <button key={c} type="button" aria-label={`Use colour ${c}`} aria-pressed={b.brandColor.toLowerCase() === c}
                onClick={() => set({ brandColor: c })} style={{ background: c }}
                className={`h-8 w-8 rounded-full border-2 ${b.brandColor.toLowerCase() === c ? 'border-ink ring-2 ring-brand ring-offset-2 ring-offset-card' : 'border-transparent'}`} />
            ))}
            <label className="flex items-center gap-2 text-sm text-muted">
              <input type="color" value={/^#[0-9a-f]{6}$/i.test(b.brandColor) ? b.brandColor : DEFAULT_BRAND}
                onChange={(e) => set({ brandColor: e.target.value })} className="h-8 w-10 cursor-pointer rounded border border-line bg-card" />
              Custom
            </label>
          </div>
        </div>
      </section>

      <section className="panel space-y-3 p-4">
        <h2 className="font-display text-lg font-semibold">Printed at the end of invoices</h2>
        <Field label="Payment details (optional)"><textarea className="field" rows={3} value={b.paymentDetails} onChange={(e) => set({ paymentDetails: e.target.value })} placeholder="Bank, account name, account number, branch" /></Field>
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
        message={`Your current cost items, packages, invoices and company details will be replaced with the backup (${pending.quotations.length} invoices).`}
        onConfirm={() => { update(() => pending); notify('Backup restored'); }} onClose={() => setPending(null)} />}
    </div>
  );
}
