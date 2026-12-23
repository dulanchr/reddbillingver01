import { FormEvent, useState } from 'react';
import type { Item, ItemKind } from '../domain/types';
import { Field, Modal, MoneyInput } from './ui';
import { lineCost } from '../domain/calc';
import { lkr, uid } from '../lib/format';

export const blankItem = (kind: ItemKind): Item => ({
  id: uid(), kind, name: '', description: '', quantity: 1, spec: '', unitCost: null,
});

export function ItemDialog({ item, isNew, onSave, onClose }: {
  item: Item; isNew: boolean; onSave: (i: Item) => void; onClose: () => void;
}) {
  const [form, setForm] = useState(item);
  const [qty, setQty] = useState(String(item.quantity));
  const set = (patch: Partial<Item>) => setForm((f) => ({ ...f, ...patch }));
  const quantity = Number(qty);
  const valid = form.name.trim() !== '' && qty.trim() !== '' && quantity > 0 && Number.isFinite(quantity);
  const noun = form.kind === 'feature' ? 'feature' : 'cost component';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSave({ ...form, name: form.name.trim(), quantity });
    onClose();
  };

  return (
    <Modal title={`${isNew ? 'Add' : 'Edit'} ${noun}`} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Name" className="col-span-2">
          <input className="field" autoFocus value={form.name} onChange={(e) => set({ name: e.target.value })}
            placeholder={form.kind === 'feature' ? 'e.g. Drone coverage' : 'e.g. Transport'} />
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
        <Field label="Internal cost per unit (LKR)" className="col-span-2">
          <MoneyInput value={form.unitCost} onChange={(unitCost) => set({ unitCost })} placeholder="Not entered" />
        </Field>
        <p className="col-span-2 text-sm text-muted">
          Line cost: <strong className="tabular-nums text-ink">{lkr(valid ? lineCost({ ...form, quantity }) : 0)}</strong>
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
