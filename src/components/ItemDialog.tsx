import { FormEvent, useState } from 'react';
import type { CostItem, Item, ItemKind } from '../domain/types';
import { Field, Modal, MoneyInput } from './ui';
import { lineCost, unitCostOf } from '../domain/calc';
import { lkr, uid } from '../lib/format';

export const blankItem = (kind: ItemKind): Item => ({
  id: uid(), kind, name: '', description: '', quantity: 1, spec: '', costItemId: null, unitCost: null,
});

export const costItemLabel = (c: CostItem) => [c.name, c.spec].filter(Boolean).join(' ');

export function ItemDialog({ item, isNew, costItems, onSave, onClose }: {
  item: Item; isNew: boolean; costItems: CostItem[]; onSave: (i: Item) => void; onClose: () => void;
}) {
  const [form, setForm] = useState(item);
  const [qty, setQty] = useState(String(item.quantity));
  const set = (patch: Partial<Item>) => setForm((f) => ({ ...f, ...patch }));
  const quantity = Number(qty);
  const valid = form.name.trim() !== '' && qty.trim() !== '' && quantity > 0 && Number.isFinite(quantity);
  const noun = form.kind === 'feature' ? 'feature' : 'cost component';
  const linked = costItems.find((c) => c.id === form.costItemId);
  const unit = unitCostOf(form, costItems);

  const link = (id: string) => {
    const c = costItems.find((x) => x.id === id);
    if (!c) return set({ costItemId: null });
    // Fill blank wording from the cost item; keep anything already typed.
    set({ costItemId: c.id, name: form.name.trim() ? form.name : c.name, spec: form.spec.trim() ? form.spec : c.spec });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSave({ ...form, name: form.name.trim(), quantity });
    onClose();
  };

  return (
    <Modal title={`${isNew ? 'Add' : 'Edit'} ${noun}`} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Cost item" className="col-span-2">
          <select className="field" value={form.costItemId ?? ''} onChange={(e) => link(e.target.value)}>
            <option value="">None, enter the cost below</option>
            {costItems.map((c) => (
              <option key={c.id} value={c.id}>
                {costItemLabel(c)} ({c.unitCost === null ? 'no cost yet' : `${lkr(c.unitCost)}${c.unit ? ` per ${c.unit}` : ''}`})
              </option>
            ))}
          </select>
        </Field>
        <Field label={form.kind === 'feature' ? 'Name shown to the client' : 'Name'} className="col-span-2">
          <input className="field" autoFocus value={form.name} onChange={(e) => set({ name: e.target.value })}
            placeholder={form.kind === 'feature' ? 'e.g. Family Album' : 'e.g. Transport'} />
        </Field>
        <Field label="Description (optional)" className="col-span-2">
          <textarea className="field" rows={2} value={form.description} onChange={(e) => set({ description: e.target.value })} />
        </Field>
        <Field label="Quantity">
          <input className="field tabular-nums" type="number" min="0" step="any" value={qty} onChange={(e) => setQty(e.target.value)} />
        </Field>
        <Field label="Size / specification (optional)">
          <input className="field" value={form.spec} onChange={(e) => set({ spec: e.target.value })} placeholder="e.g. 16x24, 20 pages" />
        </Field>
        {linked ? (
          <p className="col-span-2 rounded-lg bg-paper p-3 text-sm text-muted">
            Cost per unit comes from the cost item: <strong className="tabular-nums text-ink">{unit === null ? 'not entered yet' : lkr(unit)}</strong>.
            Change it on the Cost items tab.
          </p>
        ) : (
          <Field label="Internal cost per unit (LKR)" className="col-span-2">
            <MoneyInput value={form.unitCost} onChange={(unitCost) => set({ unitCost })} placeholder="Not entered" />
          </Field>
        )}
        <p className="col-span-2 text-sm text-muted">
          Line cost: <strong className="tabular-nums text-ink">{lkr(valid ? lineCost({ ...form, quantity }, costItems) : 0)}</strong>
          {form.kind === 'cost' && '. Clients never see cost components.'}
        </p>
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={!valid}>{isNew ? 'Add' : 'Save changes'}</button>
        </div>
      </form>
    </Modal>
  );
}
