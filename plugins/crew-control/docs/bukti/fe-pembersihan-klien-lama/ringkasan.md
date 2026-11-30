## Sebelum / sesudah (status: LULUS)
- Dihapus: `web/`, 11 spec lama di `tests/e2e/` (tersisa `helpers.ts`, `server.ts`), 7 tes `*-web` / `web-lib`, dan tes `answers`, `breakpoint`, `evidence-render`, `new-run-tim`.
- `typecheck` tanpa `-p web`; `web/src` keluar dari `tsconfig.json`.
- `mermaid`, `@xyflow/react`, `react-markdown`, `remark-gfm` dicabut; `package-lock.json` diperbarui.
- `tests/e2e/server.ts` menyajikan `client/dist`.
- `test/push-pwa.test.ts` menguji `client/public` (sw.js dan manifest); `test/tim-data.test.ts` memindai `client/src` kecuali `contoh.ts`.
