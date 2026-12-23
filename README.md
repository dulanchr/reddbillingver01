# Wedding package studio

React + TypeScript + Tailwind. Data is kept in the browser (localStorage).

    npm install
    npm run dev      # local development
    npm run build    # produces a single self-contained dist/index.html

## Layout

    src/domain/    types, calculations, service catalogue with starting packages
    src/lib/       storage, PDF export, file saving, formatting
    src/pages/     Packages, New quotation, Quotations, Business
    src/components/

## Adding another service

Add a `ServiceDefinition` in `src/domain/services.ts`. Note that:
- existing saved data needs its new starting packages merged in (`load()` in `src/lib/store.ts`);
- the Packages page should then filter by `serviceId`, and the tab labels that say "wedding" need updating;
- every service currently has the three grades A, B and C.

## Notes

- PDFs use built-in fonts, so only Latin characters print. Embed a font in `src/lib/pdf.ts` for Sinhala or Tamil.
- To share data between devices or staff, replace `src/lib/store.ts` with a database-backed version.
