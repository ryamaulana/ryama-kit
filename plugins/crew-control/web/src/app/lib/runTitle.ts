// Satu sumber judul run untuk Riwayat, Run lama, dan Banding (PRD F12): judul dari server, jatuh ke prompt (aturan sama dengan src/compare.ts).
export const runTitle = (run: { title?: string | null; prompt: string }): string => run.title?.trim() || run.prompt.slice(0, 80);
