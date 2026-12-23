export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const lkr = (n: number) =>
  `${n < 0 ? '-' : ''}LKR ${Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

const pad = (n: number) => String(n).padStart(2, '0');
/** Local calendar date as YYYY-MM-DD. */
export const isoDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const daysFromNow = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return isoDate(d);
};

export const niceDate = (iso: string) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};
