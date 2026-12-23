import { useState } from 'react';
import type { AppData, Grade, GradeId, Item, ItemKind, Package } from '../domain/types';
import { GRADE_IDS } from '../domain/types';
import { lineCost, totals, unitCostOf } from '../domain/calc';
import type { Update } from '../lib/store';
import { lkr, uid } from '../lib/format';
import { Confirm, Field, Modal, MoneyInput } from '../components/ui';
import { blankItem, ItemDialog } from '../components/ItemDialog';

const blankPackage = (name: string, serviceId: string): Package => ({
  id: uid(), serviceId, name,
  grades: { A: { price: null, items: [] }, B: { price: null, items: [] }, C: { price: null, items: [] } },
});

const copyPackage = (p: Package, name: string): Package => {
  const next: Package = structuredClone(p);
  next.id = uid();
  next.name = name;
  GRADE_IDS.forEach((g) => next.grades[g].items.forEach((i) => { i.id = uid(); }));
  return next;
};

export function PackagesPage({ data, update, packageId, gradeId, onSelect, onQuote }: {
  data: AppData; update: Update; packageId: string; gradeId: GradeId;
  onSelect: (packageId: string, grade: GradeId) => void; onQuote: () => void;
}) {
  const pkg = data.packages.find((p) => p.id === packageId) ?? data.packages[0];
  const grade = pkg.grades[gradeId];
  const cat = data.costItems;
  const t = totals(grade, cat);
  const [editing, setEditing] = useState<{ item: Item; isNew: boolean } | null>(null);
  const [removing, setRemoving] = useState<Item | null>(null);
  const [deletingPackage, setDeletingPackage] = useState(false);
  const [newName, setNewName] = useState<{ name: string; copy: boolean } | null>(null);

  const patchPackage = (fn: (p: Package) => Package) =>
    update((d) => ({ ...d, packages: d.packages.map((p) => (p.id === pkg.id ? fn(p) : p)) }));
  const patchGrade = (fn: (g: Grade) => Grade) =>
    patchPackage((p) => ({ ...p, grades: { ...p.grades, [gradeId]: fn(p.grades[gradeId]) } }));
  const saveItem = (item: Item) =>
    patchGrade((g) => ({
      ...g,
      items: g.items.some((i) => i.id === item.id)
        ? g.items.map((i) => (i.id === item.id ? item : i))
        : [...g.items, item],
    }));

  const addPackage = () => {
    if (!newName) return;
    const next = newName.copy ? copyPackage(pkg, newName.name.trim()) : blankPackage(newName.name.trim(), pkg.serviceId);
    update((d) => ({ ...d, packages: [...d.packages, next] }));
    onSelect(next.id, gradeId);
    setNewName(null);
  };

  const section = (kind: ItemKind, title: string, hint: string, addLabel: string) => {
    const items = grade.items.filter((i) => i.kind === kind);
    return (
      <section className="panel">
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div>
            <h2 className="font-display text-lg font-semibold">{title}</h2>
            <p className="text-xs text-muted">{hint}</p>
          </div>
          <button type="button" className="btn" onClick={() => setEditing({ item: blankItem(kind), isNew: true })}>{addLabel}</button>
        </header>
        {items.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted">Nothing here yet. Use “{addLabel}” to add one.</p>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((i) => (
              <li key={i.id} className="grid grid-cols-2 items-center gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_9rem_8rem_auto]">
                <div className="col-span-2 min-w-0 break-words sm:col-span-1">
                  <p className="text-sm font-semibold">
                    {i.name} <span className="font-medium tabular-nums text-muted">× {i.quantity}</span>
                  </p>
                  {(i.spec || i.description) && (
                    <p className="text-xs text-muted">{[i.spec, i.description].filter(Boolean).join(' · ')}</p>
                  )}
                </div>
                {i.costItemId ? (
                  <div>
                    <span className="label">Cost per unit</span>
                    <span className="block text-sm tabular-nums">
                      {unitCostOf(i, cat) === null ? <span className="text-warn">Not entered</span> : lkr(unitCostOf(i, cat)!)}
                      <span className="block text-xs text-muted">from cost items</span>
                    </span>
                  </div>
                ) : (
                  <label>
                    <span className="label">Cost per unit</span>
                    <MoneyInput value={i.unitCost} placeholder="Not entered" aria-label={`Cost per unit for ${i.name}`}
                      onChange={(unitCost) => saveItem({ ...i, unitCost })} />
                  </label>
                )}
                <div className="text-right">
                  <span className="label">Line cost</span>
                  <span className="text-sm font-semibold tabular-nums">{unitCostOf(i, cat) === null ? '—' : lkr(lineCost(i, cat))}</span>
                </div>
                <div className="col-span-2 flex justify-end gap-3 sm:col-span-1">
                  <button type="button" className="btn-link" onClick={() => setEditing({ item: i, isNew: false })}>Edit</button>
                  <button type="button" className="btn-link !text-bad" onClick={() => setRemoving(i)}>Remove</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Package" className="min-w-48">
          <select className="field" value={pkg.id} onChange={(e) => onSelect(e.target.value, gradeId)}>
            {data.packages.map((p) => {
              const prices = GRADE_IDS.map((g) => p.grades[g].price).filter((n): n is number => n !== null);
              return <option key={p.id} value={p.id}>{p.name}{prices.length ? ` (from ${lkr(Math.min(...prices))})` : ''}</option>;
            })}
          </select>
        </Field>
        <Field label="Package name" className="min-w-56 flex-1 sm:max-w-sm">
          <input className="field font-semibold" value={pkg.name}
            onChange={(e) => patchPackage((p) => ({ ...p, name: e.target.value }))} />
        </Field>
        <button type="button" className="btn" onClick={() => setNewName({ name: '', copy: false })}>New package</button>
        <button type="button" className="btn" onClick={() => setNewName({ name: `${pkg.name} copy`, copy: true })}>Duplicate</button>
        {data.packages.length > 1 && (
          <button type="button" className="btn" onClick={() => setDeletingPackage(true)}>Delete package</button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-4" role="group" aria-label="Grade">
        {GRADE_IDS.map((g) => {
          const gt = totals(pkg.grades[g], cat);
          const price = pkg.grades[g].price;
          const on = g === gradeId;
          return (
            <button type="button" key={g} aria-pressed={on} onClick={() => onSelect(pkg.id, g)}
              className={`panel min-w-0 p-3 text-left sm:p-4 ${on ? '!border-brand ring-2 ring-brand' : 'hover:border-brand'}`}>
              <span className="block font-display text-base font-semibold sm:text-lg">Grade {g}</span>
              <span className="block break-words text-sm font-bold tabular-nums sm:text-xl">{price === null ? 'No price' : lkr(price)}</span>
              <span className={`mt-1 block text-xs ${gt.profit !== null && gt.profit < 0 ? 'text-bad' : 'text-muted'}`}>
                {gt.profit === null ? 'Set a price' : `Profit ${lkr(gt.profit)}`}
              </span>
              {gt.missing > 0 && <span className="block text-xs text-warn">{gt.missing} costs missing</span>}
            </button>
          );
        })}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="order-2 space-y-5 lg:order-1">
          {section('feature', `Grade ${gradeId} features`, 'Shown on the invoice.', 'Add feature')}
          {section('cost', 'Internal cost components', 'Travel, assistants, editing and other costs. Never shown to clients.', 'Add cost')}
        </div>

        <aside className="panel order-1 space-y-4 p-4 lg:sticky lg:top-4 lg:order-2">
          <Field label={`Grade ${gradeId} selling price (LKR)`}>
            <MoneyInput value={grade.price} placeholder="Enter a price" className="!text-lg font-bold"
              onChange={(price) => patchGrade((g) => ({ ...g, price }))} />
          </Field>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-2"><dt className="text-muted">Total internal cost</dt>
              <dd className="font-semibold tabular-nums">{lkr(t.cost)}</dd></div>
            <div className="flex justify-between gap-2 border-t border-line pt-2"><dt className="font-semibold">Profit</dt>
              <dd className={`font-bold tabular-nums ${t.profit === null ? 'text-muted' : t.profit < 0 ? 'text-bad' : 'text-good'}`}>
                {t.profit === null ? 'Set a price' : lkr(t.profit)}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-muted">Margin</dt>
              <dd className="tabular-nums">{t.margin === null ? '—' : `${t.margin.toFixed(1)}%`}</dd></div>
          </dl>
          {t.missing > 0 && (
            <p className="text-xs text-warn">
              {t.missing} of {grade.items.length} items have no cost yet, so the real profit is probably lower.
            </p>
          )}
          <button type="button" className="btn btn-primary w-full" disabled={grade.price === null} onClick={onQuote}>
            Invoice Grade {gradeId}
          </button>
          {grade.price === null && <p className="text-xs text-muted">Enter a price to create an invoice.</p>}
        </aside>
      </div>

      {editing && <ItemDialog {...editing} costItems={cat} onSave={saveItem} onClose={() => setEditing(null)} />}
      {removing && (
        <Confirm title="Remove item?" action="Remove"
          message={`“${removing.name}” will be removed from Grade ${gradeId}. Saved invoices keep it.`}
          onConfirm={() => patchGrade((g) => ({ ...g, items: g.items.filter((i) => i.id !== removing.id) }))}
          onClose={() => setRemoving(null)} />
      )}
      {deletingPackage && (
        <Confirm title="Delete package?" action="Delete package"
          message={`“${pkg.name}” and all three of its grades will be deleted. Saved invoices are not affected.`}
          onConfirm={() => {
            const rest = data.packages.filter((p) => p.id !== pkg.id);
            update((d) => ({ ...d, packages: d.packages.filter((p) => p.id !== pkg.id) }));
            onSelect(rest[0].id, gradeId);
          }}
          onClose={() => setDeletingPackage(false)} />
      )}
      {newName !== null && (
        <Modal title={newName.copy ? 'Duplicate package' : 'New package'} onClose={() => setNewName(null)}>
          <form onSubmit={(e) => { e.preventDefault(); if (newName.name.trim()) addPackage(); }} className="space-y-4">
            <Field label="Name of the new package">
              <input className="field" autoFocus value={newName.name} placeholder="e.g. Engagement Package"
                onChange={(e) => setNewName({ ...newName, name: e.target.value })} />
            </Field>
            <p className="text-sm text-muted">{newName.copy
              ? `Starts as a copy of “${pkg.name}”, with all three grades.`
              : 'Starts empty, with Grades A, B and C. Add features, costs and a price to each grade.'}</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn" onClick={() => setNewName(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={!newName.name.trim()}>{newName.copy ? 'Duplicate' : 'Create'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
