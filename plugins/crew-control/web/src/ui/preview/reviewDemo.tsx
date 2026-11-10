// Pratinjau Review milestone dengan DATA CONTOH (bukan API): milestone UI 24 item, 5 batch, proyek toconnect.
// keadaan: (kosong) siap | catatan | memuat | galat | kosong | disetujui | terkirim
import { useState } from 'react';
import { ReviewView, type ReviewBatch } from '../screens/ReviewView.js';
import type { ReviewItem, EvidenceBody } from '../review/EvidenceCard.js';
import barAtas from './bukti/bar-atas.png';
import chat from './bukti/chat-pertanyaan.png';
import kolom from './bukti/kolom-agent.png';
import l1180 from './bukti/layar-proyek-1180.png';
import l1440 from './bukti/layar-proyek-1440.png';
import gelap from './bukti/layar-proyek-gelap.png';
import peta from './bukti/peta-alur.png';

const img = (src: string, alt: string): EvidenceBody => ({ kind: 'image', src, alt });
const mermaid: EvidenceBody = {
  kind: 'mermaid', alt: 'Tabel item berisi kolom id, judul, status; tabel bukti merujuk item lewat item_id',
  svg: `<svg viewBox="0 0 480 300" xmlns="http://www.w3.org/2000/svg" role="presentation">
  <rect class="rv-d-box" x="24" y="48" width="180" height="140" rx="4"/><text class="rv-d-head" x="40" y="76">items</text>
  <text class="rv-d-txt" x="40" y="104">id</text><text class="rv-d-txt" x="40" y="128">judul</text><text class="rv-d-txt" x="40" y="152">status</text>
  <rect class="rv-d-box" x="276" y="48" width="180" height="140" rx="4"/><text class="rv-d-head" x="292" y="76">bukti</text>
  <text class="rv-d-txt" x="292" y="104">item_id</text><text class="rv-d-txt" x="292" y="128">jenis</text><text class="rv-d-txt" x="292" y="152">path</text>
  <path class="rv-d-ln" d="M204 118H276"/><path class="rv-d-arr" d="M276 118l-8-4v8z"/>
  <text class="rv-d-txt" x="212" y="108">1..n</text></svg>`,
};
const chart: EvidenceBody = {
  kind: 'chart', type: 'line', x: ['0', '50', '100', '200', '400'], unit: 'ms', alt: 'Latensi p95 naik dari 38 ke 71 ms saat beban naik dari 0 ke 400 permintaan per detik',
  series: [{ name: 'p95', values: [38, 41, 49, 58, 71] }],
};
const bars: EvidenceBody = {
  kind: 'chart', type: 'bar', x: ['be', 'fe', 'ui-designer', 'qa'], unit: 'rb token', alt: 'Token per agent: be 212, fe 180, ui-designer 164, qa 96 ribu',
  series: [{ name: 'token', values: [212, 180, 164, 96] }],
};
const tests = (passed: number, failed: number, files: string[], note: string): EvidenceBody => ({ kind: 'tests', passed, failed, command: 'npm test', files, note });

type Row = [string, string, string, EvidenceBody, string?];
const B: { name: string; commit: string; files: number; rows: Row[] }[] = [
  { name: 'Fondasi', commit: 'a41c9e2', files: 18, rows: [
    ['Skema database', 'be', 'Tabel item dan bukti saling merujuk lewat item_id.', mermaid],
    ['Pemindai bukti', 'be', 'Pemindai membaca bukti.json dan menandai berkas yang hilang.', tests(14, 0, ['test/evidence.test.ts'], '14 tes lulus dalam 2,1 detik')],
    ['Token desain', 'ui-designer', 'Warna, huruf, dan jarak satu sumber untuk terang dan gelap.', img(l1180, 'Layar proyek di 1180 px')],
    ['Rel navigasi', 'fe', 'Rel kiri dengan lencana Butuh kamu.', img(kolom, 'Kolom agent di Layar proyek')],
    ['Kontrak API run', 'be', 'Endpoint run baru dan lanjutkan, kode galat 409 saat sibuk.', tests(22, 0, ['test/run.test.ts', 'test/api.test.ts'], '22 tes lulus')],
  ] },
  { name: 'Layar proyek', commit: 'b7d03f1', files: 26, rows: [
    ['Bar atas proyek', 'ui-designer', 'Deret stasiun milestone dengan penghitung selesai.', img(barAtas, 'Bar atas Layar proyek')],
    ['Peta jalur', 'ui-designer', 'Jalur paralel antar item, stasiun Butuh kamu berwarna oranye.', img(peta, 'Peta alur item')],
    ['Kolom agent', 'fe', 'Satu baris per agent dengan status dan token berjalan.', img(kolom, 'Kolom agent')],
    ['Kartu pertanyaan', 'fe', 'Pertanyaan agent muncul di chat dengan pilihan jawaban.', img(chat, 'Kartu pertanyaan di chat')],
    ['Layar proyek gelap', 'ui-designer', 'Tema gelap dengan kontras teks di atas 4,5 banding 1.', img(gelap, 'Layar proyek tema gelap')],
  ] },
  { name: 'Run dan chat', commit: 'c92e5a8', files: 21, rows: [
    ['Mockup run baru', 'ui-designer', 'Kotak ketik dengan chip perintah, bisa dicoba langsung.', { kind: 'mockup', src: new URL('./bukti/contoh.html', import.meta.url).href, title: 'Mockup run baru' }],
    ['Alur jeda dan lanjut', 'fe', 'Jeda menyimpan sesi, lanjut membuka sesi baru.', tests(9, 1, ['tests/e2e/jeda.spec.ts'], '1 tes gagal: tombol Lanjut belum aktif setelah jeda kedua')],
    ['Rekaman alur run', 'qa', 'Rekaman layar satu run dari awal sampai selesai.', { kind: 'large', label: 'alur-run.mp4', detail: '38 MB, 2 menit 14 detik', fileKind: 'video' }],
    ['Token per agent', 'qa', 'be paling banyak memakai token pada milestone ini.', bars],
    ['Pesan galat run sibuk', 'fe', '', { kind: 'none' }],
  ] },
  { name: 'Kesehatan kit', commit: 'd18f7c4', files: 17, rows: [
    ['Latensi API', 'qa', 'Latensi p95 tetap di bawah 80 ms sampai 400 permintaan per detik.', chart],
    ['Temuan keamanan', 'cyber', 'Dua temuan sedang, keduanya sudah diperbaiki.', { kind: 'summary', rows: [['Token API di log', 'Sedang, diperbaiki'], ['Path keluar folder kerja', 'Sedang, diperbaiki'], ['Header CSP', 'Rendah, dicatat']], note: 'Tinjauan 4 Nov, 3 temuan' }],
    ['Ringkasan perubahan', 'be', 'Empat berkas inti berubah, semua dengan tes.', { kind: 'summary', mono: true, rows: [['src/evidence/scan.ts', '+212 -18'], ['src/server/routes.ts', '+64 -9'], ['test/evidence.test.ts', '+188']], note: '3 dari 11 berkas' }],
    ['Grafik token milestone', 'ui-designer', 'Riwayat token per milestone dengan periode sebelumnya.', img(l1440, 'Layar proyek 1440')],
    ['Tes metrik dasar', 'qa', 'Metrik dasar dihitung dari 64 item contoh.', { kind: 'missing', path: 'docs/bukti/kh02-be-metrik/tes.json' }],
  ] },
  { name: 'Penutup', commit: 'e05b6d3', files: 9, rows: [
    ['Panel Pengaturan', 'ui-designer', 'Saklar bunyi dan pilihan tema di panel kanan.', img(l1440, 'Layar proyek dengan panel')],
    ['Catatan rilis', 'fe', 'Dua kalimat ringkas untuk pemilik.', { kind: 'summary', rows: [['Layar baru', '3'], ['Perbaikan', '5']] }],
    ['Cek aksesibilitas', 'qa', 'Fokus keyboard terlihat di semua layar.', tests(31, 0, ['tests/e2e/a11y.spec.ts'], '31 tes lulus')],
    ['Dokumentasi', 'be', 'README menjelaskan perintah mulai dan struktur folder.', { kind: 'none' }],
  ] },
];

let n = 0;
const batches: ReviewBatch[] = B.map((b, k) => ({
  id: `b${k}`, name: b.name, commit: b.commit, files: b.files,
  items: b.rows.map(([title, agent, description, evidence]): ReviewItem => { n++; return { id: `rv${n}`, index: n, title, agent, description, evidence }; }),
}));

const summary = [
  { label: 'Item', value: '24', compare: '2 tanpa bukti · 1 hilang' },
  { label: 'Token', value: '1,32 jt', emphasis: '+8%', compare: 'dari milestone sejenis' },
  { label: 'Waktu', value: '5 j 50 mnt', emphasis: '-12%', compare: 'dari milestone sejenis' },
  { label: 'Perubahan', value: '5 commit', compare: '91 berkas' },
];

const qs = new URLSearchParams(location.search);
const keadaan = qs.get('keadaan') ?? '';

export function ReviewDemo() {
  const [notes, setNotes] = useState<Record<string, string>>(keadaan === 'catatan'
    ? { rv3: 'Kontras label stasiun masih tipis di tema gelap.', rv12: 'Tombol Lanjut harus aktif setelah jeda kedua.' } : {});
  const [st, setSt] = useState<'ready' | 'approved' | 'sent'>(keadaan === 'disetujui' ? 'approved' : keadaan === 'terkirim' ? 'sent' : 'ready');
  const [say, setSay] = useState('');
  const status = keadaan === 'memuat' ? 'loading' : keadaan === 'kosong' ? 'empty' : keadaan === 'galat' ? 'error' : st;
  const count = Object.keys(notes).length;
  return (
    <ReviewView
      status={status}
      project={{ name: 'toconnect', path: 'D:/01_Workspace/clients/toconnect', href: '/proyek/toconnect' }}
      title="Review · UI"
      statusLabel={st === 'approved' ? 'Disetujui 4 Nov, 16.20' : st === 'sent' ? 'Perbaikan dikirim' : 'Siap review'}
      sampleLabel="Data contoh"
      summary={summary}
      summaryShort={['24 item · 2 tanpa bukti · 1 hilang', '1,32 jt token · 5 j 50 mnt · 5 commit']}
      batches={batches}
      notes={notes}
      doneText={st === 'sent' ? `${count} catatan diteruskan ke agent. Milestone ini dikerjakan ulang.` : 'Milestone berikutnya mulai otomatis.'}
      caption="Gambar bukti adalah tangkapan layar contoh dari Layar proyek."
      onNoteSave={(id, t) => { setNotes((o) => ({ ...o, [id]: t })); setSay('Catatan disimpan'); }}
      onNoteDelete={(id) => setNotes((o) => { const { [id]: _x, ...r } = o; return r; })}
      onApprove={() => setSt('approved')}
      onSendFixes={() => setSt('sent')}
      onRetry={() => setSay('Dimuat ulang')}
      onOpenFile={() => setSay('Berkas asli dibuka')}
      onNavigate={(_h, e) => e.preventDefault()}
      announce={say}
    />
  );
}
