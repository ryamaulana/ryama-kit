// Logika murni run lama baca saja (/riwayat/:runId): data RunDetail -> props tampilan (UX T7, PRD F12).
import { countTokens, TERMINAL_STATUSES } from '../../../../src/contract/common.js';
import type { Batch, AgentActivity } from '../../../../src/contract/messages.js';
import type { Evidence } from '../../../../src/contract/evidence.js';
import type { Run } from '../../../../src/contract/runs.js';
import type { PanelItem } from './answers.js';
export { runTitle } from './runTitle.js'; // judul run lama: ArchiveRunContainer memakai ini
import { formatDuration, formatTokens } from './format.js';

export type BatchRow = { batch: number; items: string; commit: string; tokens: string; duration: string };
export type EvidenceListRow = { title: string; kind: string; agent: string; note: string };

/** Baris Riwayat batch: Token = masuk + keluar + cache tulis (UX 11); commit 7 huruf atau alasan kosong. */
export function batchRows(batches: Batch[]): BatchRow[] {
  return [...batches].sort((a, b) => a.number - b.number).map((b) => ({
    batch: b.number,
    items: `${b.itemKeys.length} item`,
    commit: b.commitHash ? b.commitHash.slice(0, 7) : b.commitError ? 'gagal' : '—',
    tokens: formatTokens(countTokens(b.tokens)),
    duration: b.endedAt ? formatDuration(Date.parse(b.endedAt) - Date.parse(b.startedAt)) : '—',
  }));
}

const KIND: Record<Evidence['kind'], string> = {
  image: 'Screenshot', mockup: 'Mockup', mermaid: 'Diagram', chart: 'Grafik', tests: 'Hasil tes', summary: 'Ringkasan', video: 'Video',
};

/** Bukti dari rincian tiap agent; id yang sama muncul sekali (agent pertama yang membawanya). Berkas hilang diberi catatan. */
export function evidenceRows(perAgent: { agent: string; evidence: Evidence[] }[]): EvidenceListRow[] {
  const seen = new Set<string>();
  const out: EvidenceListRow[] = [];
  for (const { agent, evidence } of perAgent) {
    for (const e of evidence) {
      if (seen.has(e.id)) continue;
      seen.add(e.id);
      out.push({ title: e.itemKey, kind: KIND[e.kind], agent, note: e.present ? e.caption : `${e.caption} (berkas tidak ditemukan)` });
    }
  }
  return out;
}

/** Nama agent unik dari activity, urutan kemunculan pertama; dipakai mengambil bukti per agent. */
export const agentNames = (activities: Pick<AgentActivity, 'agent' | 'startedAt'>[]): string[] =>
  [...new Set([...activities].sort((a, b) => a.startedAt.localeCompare(b.startedAt)).map((a) => a.agent))];

/** Fakta bar atas run lama. Model huruf awal besar; tanpa angka = strip. */
export function runFacts(run: Pick<Run, 'tokens' | 'durationMs' | 'model' | 'startedAt'>, batches: Batch[], milestone: { name: string } | null) {
  const when = new Date(run.startedAt);
  return [
    ...(milestone ? [{ label: 'Milestone', value: milestone.name }] : []),
    { label: 'Batch', value: String(batches.length) },
    { label: 'Token', value: run.tokens ? formatTokens(countTokens(run.tokens)) : '—' },
    { label: 'Durasi', value: run.durationMs == null ? '—' : formatDuration(run.durationMs) },
    { label: 'Model', value: run.model ? run.model.charAt(0).toUpperCase() + run.model.slice(1) : '—' },
    { label: 'Mulai', value: when.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) },
  ];
}

/** Pita Baca saja: tautan ke run terakhir hanya bila ini bukan run terakhir dan proyeknya dikenal. */
export function archiveBanner(isLatest: boolean, latestHref: string | null): { text: string; href?: string } {
  if (isLatest) return { text: 'Run lama dari Riwayat, hanya bisa dibaca.' };
  return { text: 'Run lama dari Riwayat, hanya bisa dibaca. Ini bukan run terakhir proyek ini.', href: latestHref ?? undefined };
}

/** 404 = run sudah dihapus atau id salah (state tidak-ditemukan); galat lain bisa dicoba lagi. */
export const isNotFound = (e: unknown): boolean => (e as { status?: number } | null)?.status === 404;

/** Run lama baca saja: kartu yang masih menunggu jawaban dibekukan (tanpa tombol jawab), bukan dihapus. */
export const freezeCards = (items: PanelItem[]): PanelItem[] =>
  items.map((it) => (('resolved' in it || it.kind === 'permission' || it.kind === 'question' || it.kind === 'milestone' || it.kind === 'decision') && !(it as { resolved?: unknown }).resolved
    ? { ...it, resolved: { text: 'Tidak dijawab di run ini', tone: 'cancel' as const } } : it) as PanelItem);

type Settled = { run: Run; activities: AgentActivity[]; messages: { state: string | null }[] };

/** Run lama tidak punya status hidup (PRD F12): run non-final jadi Terhenti, agent Jalan jadi status akhir run (Gagal bila run gagal/terputus), pertanyaan pending tidak lagi menunggu. */
export function settleArchive<T extends Settled>(d: T): T {
  const terminal = TERMINAL_STATUSES.includes(d.run.status);
  const run = terminal ? d.run : { ...d.run, status: 'stopped' as const, pending: 0 };
  const failed = run.status === 'failed' || run.status === 'disconnected';
  const activities = d.activities.map((a) => (a.status === 'running' ? { ...a, status: failed ? 'failed' as const : 'done' as const } : a));
  // 'cancelled' = nilai state yang sudah ada di kontrak Message untuk pertanyaan yang tak lagi bisa dijawab.
  const messages = d.messages.map((m) => (m.state === 'pending' ? { ...m, state: 'cancelled' as const } : m));
  return { ...d, run: { ...run, pending: 0 }, activities, messages };
}
