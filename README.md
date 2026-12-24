# Wedding package studio

React + TypeScript + Tailwind. Data is kept in the browser (localStorage).

    npm install
    npm run dev      # local development
    npm run build    # produces a single self-contained dist/index.html

## Layout

    src/domain/    types, calculations, service catalogue with starting packages and cost items
    src/lib/       storage, PDF export, file saving, formatting
    src/pages/     Cost items, Packages, New quotation, Quotations, Company
    src/components/

## Adding another service

Add a `ServiceDefinition` in `src/domain/services.ts`. Note that:
- existing saved data needs its new starting packages merged in (`upgrade()` in `src/lib/store.ts`);
- the Packages page should then filter by `serviceId`, and the tab labels that say "wedding" need updating;
- every service currently has the three grades A, B and C.

## Notes

- Documents are invoices (numbered INV-YYYY-NNN). In the code they are still called quotations (`Quotation`, `data.quotations`), so saved data and backups keep loading.
- PDFs use built-in fonts, so only Latin characters print. Embed a font in `src/lib/pdf.ts` for Sinhala or Tamil.
- To share data between devices or staff, replace `src/lib/store.ts` with a database-backed version.
- Saved data is version 2. `upgrade()` in `src/lib/store.ts` converts version 1 data and backups (single-package quotations, no cost items) when they are loaded.
- Package lines linked to a cost item take their cost from it live; deleting a cost item copies its last cost onto those lines.
- The logo is stored in the browser as a PNG data URL (shrunk to at most 800x400), so keep backups if you clear site data.
