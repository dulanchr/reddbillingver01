import { ReactNode, useEffect, useRef, useState } from 'react';

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title}
      className="panel w-[min(32rem,calc(100vw-2rem))] p-5 text-ink backdrop:bg-black/50">
      <h2 className="mb-4 font-display text-xl font-semibold">{title}</h2>
      {children}
    </dialog>
  );
}

export function Confirm({ title, message, action, onConfirm, onClose }: {
  title: string; message: string; action: string; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-muted">{message}</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={() => { onConfirm(); onClose(); }}>{action}</button>
      </div>
    </Modal>
  );
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

const parse = (s: string): number | null => {
  const t = s.replace(/[,\s]/g, '');
  if (t === '') return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : null;
};
const show = (n: number | null) => (n === null ? '' : n.toLocaleString('en-US', { maximumFractionDigits: 2 }));

/** Money input. Blank means "not set", which is different from zero. */
export function MoneyInput({ value, onChange, className = '', ...rest }: {
  value: number | null; onChange: (n: number | null) => void; className?: string;
  id?: string; placeholder?: string; 'aria-label'?: string;
}) {
  const [text, setText] = useState<string | null>(null);
  return (
    <input {...rest} inputMode="decimal" className={`field tabular-nums ${className}`}
      value={text ?? show(value)}
      onFocus={() => setText(show(value))}
      onBlur={() => setText(null)}
      onChange={(e) => {
        const next = e.target.value;
        if (!/^[\d,]*\.?\d{0,2}$/.test(next) || next.length > 14) return;
        setText(next);
        onChange(parse(next));
      }} />
  );
}
