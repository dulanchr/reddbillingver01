import { useEffect, useState } from 'react';
import { useHotState } from './lib/hot';
import type { GradeId, Quotation, QuoteDraft } from './domain/types';
import { useAppData } from './lib/store';
import { saveFile } from './lib/download';
import { pdfName, quotationPdf } from './lib/pdf';
import { PackagesPage } from './pages/PackagesPage';
import { emptyDraft, NewQuotePage } from './pages/NewQuotePage';
import { QuotationsPage } from './pages/QuotationsPage';
import { CompanyPage } from './pages/CompanyPage';
import { CostItemsPage } from './pages/CostItemsPage';

const TABS = [
  ['cost-items', 'Cost items'], ['packages', 'Packages'], ['new-invoice', 'New invoice'],
  ['invoices', 'Invoices'], ['company', 'Company'],
] as const;
type Tab = (typeof TABS)[number][0];
const tabFromHash = (): Tab => TABS.find(([id]) => `#${id}` === location.hash)?.[0] ?? 'packages';

export default function App() {
  const { data, setData, saveFailed } = useAppData();
  const [tab, setTab] = useState<Tab>(tabFromHash);
  const [selected, setSelected] = useState<{ packageId: string; grade: GradeId }>({ packageId: data.packages[0].id, grade: 'A' });
  const [draft, setDraft] = useState<QuoteDraft>(() => emptyDraft(data.packages[0].id, 'A'));
  const [openId, setOpenId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useHotState({ tab, selected, draft }, (s) => {
    setTab(s.tab);
    setSelected(s.selected);
    if (Array.isArray(s.draft?.lines)) setDraft(s.draft);
  });

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(t);
  }, [message]);

  const go = (next: Tab) => {
    setTab(next);
    setOpenId(null);
    try { history.replaceState(null, '', `#${next}`); } catch { /* sandboxed */ }
    window.scrollTo(0, 0);
  };

  const download = async (q: Quotation) => {
    try {
      setMessage(await saveFile(pdfName(q), quotationPdf(q)));
    } catch {
      setMessage('The PDF could not be created. Please try again.');
    }
  };

  const saveQuote = (q: Quotation, andDownload: boolean) => {
    setData((d) => ({ ...d, quotations: [q, ...d.quotations], nextQuoteNumber: d.nextQuoteNumber + 1 }));
    setDraft(emptyDraft(draft.lines[0]?.packageId ?? data.packages[0].id, draft.lines[0]?.grade ?? 'A'));
    go('invoices');
    setOpenId(q.id);
    if (andDownload) download(q);
    else setMessage(`Saved ${q.number}`);
  };

  const openTab = (id: Tab) => {
    // Start a fresh draft from whatever is selected on the Packages tab.
    if (id === 'new-invoice' && !draft.client.name && draft.lines.length <= 1) setDraft(emptyDraft(selected.packageId, selected.grade));
    go(id);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pt-5">
        <div className="min-w-0 pb-3">
          <h1 className="break-words font-display text-2xl font-semibold text-brand">{data.business.name || 'Wedding package studio'}</h1>
          <p className="text-xs text-muted">Wedding packages and invoices</p>
        </div>
        <nav className="flex max-w-full gap-1 overflow-x-auto" aria-label="Sections">
          {TABS.map(([id, label]) => (
            <button type="button" key={id} onClick={() => openTab(id)} aria-current={tab === id ? 'page' : undefined}
              className={`whitespace-nowrap border-b-2 px-2 sm:px-3 py-2.5 text-sm font-semibold ${tab === id ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink'}`}>
              {label}
            </button>
          ))}
        </nav>
      </header>

      {saveFailed && <p role="alert" className="panel mt-4 !border-bad p-3 text-sm text-bad">This browser is not saving your changes. Download a backup from the Company tab before you close the page.</p>}

      <main className="pt-5">
        {tab === 'packages' && (
          <PackagesPage data={data} update={setData} packageId={selected.packageId} gradeId={selected.grade}
            onSelect={(packageId, grade) => setSelected({ packageId, grade })}
            onQuote={() => {
              // A draft that is already under way gets this package added; otherwise start from it.
              const line = { packageId: selected.packageId, grade: selected.grade };
              const started = draft.client.name.trim() !== '' || draft.lines.length > 1;
              const already = draft.lines.some((l) => l.packageId === line.packageId && l.grade === line.grade);
              setDraft(started ? (already ? draft : { ...draft, lines: [...draft.lines, line] }) : { ...draft, lines: [line] });
              go('new-invoice');
            }} />
        )}
        {tab === 'new-invoice' && <NewQuotePage data={data} draft={draft} setDraft={setDraft} onSave={saveQuote} />}
        {tab === 'invoices' && <QuotationsPage data={data} update={setData} openId={openId} setOpenId={setOpenId} onDownload={download} onNew={() => openTab('new-invoice')} />}
        {tab === 'cost-items' && <CostItemsPage data={data} update={setData} />}
        {tab === 'company' && <CompanyPage data={data} update={setData} notify={setMessage} />}
      </main>

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-4 flex justify-center px-4">
        {message && <p className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-paper shadow-lg">{message}</p>}
      </div>
    </div>
  );
}
