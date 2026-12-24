import { FormEvent, useState } from 'react';
import type { AppData, CostItem } from '../domain/types';
import { GRADE_IDS } from '../domain/types';
import { usesOf } from '../domain/calc';
import type { Update } from '../lib/store';
import { lkr, uid } from '../lib/format';
import { Confirm, Field, Modal, MoneyInput } from '../components/ui';

const blank = (): CostItem => ({ id: uid(), name: '', spec: '', category: '', unit: '', unitCost: null, notes: '' });

function CostItemDialog({ item, isNew, categories, onSave, onClose }: {
  item: CostItem; isNew: boolean; categories: string[]; onSave: (c: CostItem) => void; onClose: () => void;
}) {
  const [form, setForm] = useState(item);
  const set = (patch: Partial<CostItem>) => setForm((f) => ({ ...f, ...patch }));
  const valid = form.name.trim() !== '';
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSave({ ...form, name: form.name.trim(), spec: form.spec.trim(), category: form.category.trim(), unit: form.unit.trim() });
    onClose();
  };
  return (
    <Modal title={isNew ? 'Add cost item' : 'Edit cost item'} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Name" className="col-span-2">
          <input className="field" autoFocus value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Album" />
        </Field>
        <Field label="Size / specification (optional)">
          <input className="field" value={form.spec} onChange={(e) => set({ spec: e.target.value })} placeholder="e.g. 12x24, 15 pages" />
        </Field>
        <Field label="Category (optional)">
          <input className="field" list="cost-categories" value={form.category} onChange={(e) => set({ category: e.target.value })} placeholder="e.g. Albums" />
          <datalist id="cost-categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label="Cost per unit (LKR)">
          <MoneyInput value={form.unitCost} onChange={(unitCost) => set({ unitCost })} placeholder="Not entered" />
        </Field>
        <Field label="Unit (optional)">
          <input className="field" value={form.unit} onChange={(e) => set({ unit: e.target.value })} placeholder="e.g. album, day" />
        </Field>
        <Field label="Notes (optional)" className="col-span-2">
          <textarea className="field" rows={2} value={form.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Supplier, last price check" />
        </Field>
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!valid}>{isNew ? 'Add' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  );
}

export function CostItemsPage({ data, update }: { data: AppData; update: Update }) {
  const [editing, setEditing] = useState<{ item: CostItem; isNew: boolean } | null>(null);
  const [removing, setRemoving] = useState<CostItem | null>(null);
  const [search, setSearch] = useState('');

  const save = (c: CostItem) => update((d) => ({
    ...d,
    costItems: d.costItems.some((x) => x.id === c.id) ? d.costItems.map((x) => (x.id === c.id ? c : x)) : [...d.costItems, c],
  }));

  /** Package lines that used the item keep its last cost as their own. */
  const remove = (c: CostItem) => update((d) => ({
    ...d,
    costItems: d.costItems.filter((x) => x.id !== c.id),
    packages: d.packages.map((p) => ({
      ...p,
      grades: Object.fromEntries(GRADE_IDS.map((g) => [g, {
        ...p.grades[g],
        items: p.grades[g].items.map((i) => (i.costItemId === c.id ? { ...i, costItemId: null, unitCost: c.unitCost } : i)),
      }])) as typeof p.grades,
    })),
  }));

  const q = search.trim().toLowerCase();
  const shown = data.costItems.filter((c) => !q || [c.name, c.spec, c.category, c.notes].join(' ').toLowerCase().includes(q));
  const categories = [...new Set(data.costItems.map((c) => c.category).filter(Boolean))].sort();
  const groups = [...new Set(shown.map((c) => c.category))]
    .sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)))
    .map((cat) => ({ cat, items: shown.filter((c) => c.category === cat) }));
  const missing = data.costItems.filter((c) => c.unitCost === null).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold">Cost items</h2>
          <p className="text-sm text-muted">What you pay for albums, prints, staff and so on. Packages use these to work out profit. Clients never see them.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input className="field w-48" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search" aria-label="Search cost items" />
          <button type="button" className="btn btn-primary" onClick={() => setEditing({ item: blank(), isNew: true })}>Add cost item</button>
        </div>
      </div>
      {missing > 0 && <p className="text-sm text-warn">{missing} of {data.costItems.length} cost items have no cost yet.</p>}

      {data.costItems.length === 0 ? (
        <p className="panel p-6 text-sm text-muted">No cost items yet. Use “Add cost item” to add things like a 12x24 album or a 12x14 enlargement.</p>
      ) : shown.length === 0 ? (
        <p className="panel p-6 text-sm text-muted">Nothing matches “{search}”.</p>
      ) : groups.map(({ cat, items }) => (
        <section key={cat} className="panel">
          <h3 className="border-b border-line px-4 py-2.5 text-sm font-bold text-muted">{cat || 'No category'}</h3>
          <ul className="divide-y divide-line">
            {items.map((c) => {
              const uses = usesOf(c.id, data.packages);
              return (
                <li key={c.id} className="grid grid-cols-2 items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
                  <div className="col-span-2 min-w-0 break-words sm:col-span-1">
                    <p className="text-sm font-semibold">{c.name}{c.spec && <span className="font-medium text-muted"> · {c.spec}</span>}</p>
                    <p className="text-xs text-muted">
                      {[c.unit && `per ${c.unit}`, uses ? `used in ${uses} package line${uses > 1 ? 's' : ''}` : 'not used in any package', c.notes].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <label>
                    <span className="label">Cost per {c.unit || 'unit'}</span>
                    <MoneyInput value={c.unitCost} placeholder="Not entered" aria-label={`Cost for ${c.name} ${c.spec}`}
                      onChange={(unitCost) => save({ ...c, unitCost })} />
                  </label>
                  <div className="flex justify-end gap-3 self-end pb-2">
                    <button type="button" className="btn-link" onClick={() => setEditing({ item: c, isNew: false })}>Edit</button>
                    <button type="button" className="btn-link !text-bad" onClick={() => setRemoving(c)}>Delete</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {editing && <CostItemDialog {...editing} categories={categories} onSave={save} onClose={() => setEditing(null)} />}
      {removing && (
        <Confirm title="Delete cost item?" action="Delete"
          message={usesOf(removing.id, data.packages)
            ? `“${removing.name} ${removing.spec}” is used in ${usesOf(removing.id, data.packages)} package lines. They will keep its current cost (${removing.unitCost === null ? 'not entered' : lkr(removing.unitCost)}) as their own.`
            : `“${removing.name} ${removing.spec}” will be deleted.`}
          onConfirm={() => remove(removing)} onClose={() => setRemoving(null)} />
      )}
    </div>
  );
}
