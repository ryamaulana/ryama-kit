// Data contoh + peta/Chat tiruan untuk pratinjau Layar proyek (rangka). Peta dan Chat sungguhan adalah item berikutnya.
import { useEffect, useState } from 'react';
import { ProjectView, BatchHistory, EvidenceList, RunNotFound, type BatchRow, type EvidenceRow } from '../project/ProjectView.js';
import { MobileProjectView } from '../project/MobileProjectView.js';
import { Sep } from '../parts/Sep.js';
import { Station } from '../project/Station.js';
import { RailMap, type RailStage } from '../project/RailMap.js';
import type { AgentRow } from '../project/AgentColumn.js';
import type { TopBarProps, RunPhase } from '../project/TopBar.js';
import { ChatDemo, agentData } from './chatDemo.js';
import { ChatPanel, type ChatItem, type ChatActions, type SideTab } from '../chat/ChatPanel.js';
import { AgentDetail } from '../chat/AgentDetail.js';

export const heavyAgents: AgentRow[] = [
  { id: 'ui-designer', name: 'ui-designer', status: 'ask', item: 'Pertanyaan menunggu di Chat' },
  { id: 'fe', name: 'fe', status: 'run', statusText: 'Jalan · putaran 3', item: 'Kerangka layar Riwayat' },
  { id: 'be', name: 'be', status: 'run', statusText: 'Jalan · putaran 2', item: 'Paginasi daftar run' },
  { id: 'prd', name: 'prd', status: 'done' }, { id: 'ux', name: 'ux', status: 'done' },
  { id: 'architect', name: 'architect', status: 'done' }, { id: 'backlog', name: 'backlog', status: 'done' },
  { id: 'ui-critic', name: 'ui-critic', status: 'ready' }, { id: 'qa', name: 'qa', status: 'ready' }, { id: 'cyber', name: 'cyber', status: 'ready' },
];
export const sandboxAgents: AgentRow[] = [
  { id: 'orkestrator', name: 'orkestrator', status: 'ready', statusText: 'Dihentikan' },
];
export const statusSix: AgentRow[] = [
  { id: 'a', name: 'orkestrator', status: 'ask', item: 'Pertanyaan warna' },
  { id: 'b', name: 'fe', status: 'run', statusText: 'Jalan · putaran 1', item: 'Form login' },
  { id: 'c', name: 'be', status: 'bad', item: 'Tes rekap gagal' },
  { id: 'd', name: 'prd', status: 'done' }, { id: 'e', name: 'qa', status: 'ready' }, { id: 'f', name: 'cyber', status: 'skipped' },
];

function HeavyMap() {
  return (
    <svg viewBox="0 0 712 384" role="img" aria-label="Alur tim: prd, ux, architect, backlog selesai; ui-designer butuh kamu; fe dan be jalan bersamaan; ui-critic, qa, cyber siap.">
      <path className="trk done" d="M64 60 H616 A32 32 0 0 1 648 92 V136 A32 32 0 0 1 616 168 H56 A32 32 0 0 0 24 200 V240 A32 32 0 0 0 56 272 H140" />
      <path className="trk live" d="M140 272 C168 272 168 244 196 244 H248" />
      <path className="trk live" d="M140 272 C168 272 168 300 196 300 H248" />
      <path className="trk todo" d="M256 244 H316 C344 244 344 272 372 272 M256 300 H316 C344 300 344 272 372 272 H640" />
      <circle className="train" cx="196" cy="244" r="3" />
      <circle className="train b" cx="196" cy="300" r="3" />
      <Station x={64} y={60} status="done" name="prd" />
      <Station x={192} y={60} status="done" name="ux" />
      <Station x={320} y={60} status="done" name="architect" />
      <Station x={448} y={60} status="done" name="backlog" />
      <Station x={96} y={272} status="ask" name="ui-designer" />
      <Station x={256} y={244} status="run" name="fe" statusText="Jalan · putaran 3" tool="Write RiwayatList.tsx" labelAbove />
      <Station x={256} y={300} status="run" name="be" statusText="Jalan · putaran 2" tool="Bash npm test -- runs" />
      <Station x={416} y={272} status="ready" name="ui-critic" />
      <Station x={528} y={272} status="ready" name="qa" />
      <Station x={640} y={272} status="ready" name="cyber" />
    </svg>
  );
}

/** Data contoh 12 agent (tim Fullstack + docs, release). */
export const twelveStages: RailStage[] = [
  [{ id: 'prd', name: 'prd', status: 'done' }], [{ id: 'ux', name: 'ux', status: 'done' }],
  [{ id: 'architect', name: 'architect', status: 'done' }], [{ id: 'backlog', name: 'backlog', status: 'done' }],
  [{ id: 'ui-designer', name: 'ui-designer', status: 'ask' }],
  [{ id: 'fe', name: 'fe', status: 'run', statusText: 'Jalan · putaran 3', tool: 'Write RiwayatList.tsx' },
   { id: 'be', name: 'be', status: 'run', statusText: 'Jalan · putaran 2', tool: 'Bash npm test -- runs' }],
  [{ id: 'ui-critic', name: 'ui-critic', status: 'ready' }], [{ id: 'qa', name: 'qa', status: 'ready' }],
  [{ id: 'cyber', name: 'cyber', status: 'ready' }], [{ id: 'docs', name: 'docs', status: 'ready' }],
  [{ id: 'release', name: 'release', status: 'ready' }],
];
const twelveAgents: AgentRow[] = twelveStages.flat().map((n) => ({ id: n.id, name: n.name, status: n.status, statusText: n.statusText,
  item: n.id === 'ui-designer' ? 'Pertanyaan menunggu di Chat' : n.id === 'fe' ? 'Kerangka layar Riwayat' : n.id === 'be' ? 'Paginasi daftar run' : undefined }));

function SandboxMap() {
  return (
    <svg viewBox="0 0 712 160" role="img" aria-label="Alur: orkestrator dihentikan.">
      <path className="trk live" d="M96 80 H300" />
      <Station x={96} y={80} status="ready" name="orkestrator" statusText="Dihentikan" />
    </svg>
  );
}

const nav = { onNavigate: (_d: unknown, e: { preventDefault(): void }) => e.preventDefault() };
export { nav as projectNav };

/** keadaan: (kosong = jalan, berat) | menunggu | jeda | henti | stop | enam */
function LiveProjectDemo({ keadaan }: { keadaan: string }) {
  const [stopOpen, setStopOpen] = useState(keadaan === 'stop');
  const [phase, setPhase] = useState<RunPhase>(keadaan === 'jeda' ? 'paused' : keadaan === 'henti' ? 'stopped' : 'run');
  const sandbox = keadaan === 'henti';
  const six = keadaan === 'enam';
  const peta = keadaan === 'peta' || keadaan === 'kosong';
  const empty = keadaan === 'kosong';
  const [sel, setSel] = useState<string | null>(null);
  const topBar: TopBarProps = empty
    ? { name: 'toconnect', path: 'clients › toconnect', sampleLabel: 'Data contoh', phase }
    : sandbox
    ? { name: '07_Sandbox', path: '07_Sandbox', phase, freeText: 'Prompt bebas · 9 langkah', tokens: '1,2 rb token', duration: '2 mnt 9 dtk' }
    : {
        name: 'toconnect', path: 'clients › toconnect', sampleLabel: 'Data contoh', phase,
        milestone: { name: 'UI', done: 7, total: 24, now: 2, batch: 'batch 2' },
        tokens: '412,6 rb token', duration: '1 j 48 mnt', waiting: 1, onJumpWaiting: () => setSel('ui-designer'),
      };
  return (
    <ProjectView
      phase={phase}
      topBar={{
        ...topBar, stopOpen,
        onPause: () => setPhase('paused'), onResume: () => setPhase('run'),
        onStopRequest: () => setStopOpen(true), onStopCancel: () => setStopOpen(false),
        onStopConfirm: () => { setStopOpen(false); setPhase('stopped'); },
      }}
      agents={{
        agents: sandbox ? sandboxAgents : six ? statusSix : peta ? (empty ? twelveAgents.map((a) => ({ id: a.id, name: a.name, status: 'ready' as const })) : twelveAgents) : heavyAgents, selectedId: sel, onSelect: setSel,
        teamNote: <>Tim <b>Fullstack</b><Sep />Lanjut backlog<br />Orkestrator <b>Sonnet</b></>,
      }}
      mapNote={sandbox || empty ? undefined : 'Batch 2 · fe dan be jalan bersamaan'}
      mapCaption={sandbox || empty ? undefined : 'Data contoh untuk keadaan berat, bukan run asli.'}
      map={sandbox ? <SandboxMap /> : peta ? <RailMap stages={twelveStages} empty={empty} onStart={() => undefined} /> : <HeavyMap />}
      chat={<ChatDemo key={phase} agentId={sel} mode={phase === 'paused' ? 'paused' : phase === 'stopped' ? 'stopped' : 'run'} />}
    />
  );
}

/** HP 375: layar=hp-proyek  keadaan: (kosong = berat, pertanyaan) | jeda | henti | stop */
function LiveMobileProjectDemo({ keadaan }: { keadaan: string }) {
  const [stopOpen, setStopOpen] = useState(keadaan === 'stop');
  const [phase, setPhase] = useState<RunPhase>(keadaan === 'jeda' ? 'paused' : keadaan === 'henti' ? 'stopped' : 'run');
  const sandbox = keadaan === 'henti';
  const topBar: TopBarProps = sandbox
    ? { name: '07_Sandbox', path: '07_Sandbox', phase, freeText: 'Prompt bebas · 9 langkah', tokens: '1,2 rb token', duration: '2 mnt 9 dtk' }
    : { name: 'toconnect', path: 'clients › toconnect', sampleLabel: 'Data contoh', phase,
        milestone: { name: 'UI', done: 7, total: 24, now: 2, batch: 'batch 2' }, tokens: '412,6 rb token', duration: '1 j 48 mnt', waiting: 1 };
  return (
    <MobileProjectView
      phase={phase}
      topBar={{
        ...topBar, stopOpen, onBack: () => undefined,
        onPause: () => setPhase('paused'), onResume: () => setPhase('run'),
        onStopRequest: () => setStopOpen(true), onStopCancel: () => setStopOpen(false),
        onStopConfirm: () => { setStopOpen(false); setPhase('stopped'); },
      }}
      agents={{ agents: sandbox ? sandboxAgents : heavyAgents, teamNote: <>Tim <b>Fullstack</b><Sep />Orkestrator <b>Sonnet</b></> }}
      chat={<ChatDemo key={phase} tabs={false} mode={phase === 'paused' ? 'paused' : phase === 'stopped' ? 'stopped' : 'run'} />}
    />
  );
}

/* ---------- Varian: run lama (riwayat-run) dan sesi desktop. keadaan: riwayat-run | riwayat-run-tidak-ditemukan | desktop ---------- */
const VARIAN = ['riwayat-run', 'riwayat-run-tidak-ditemukan', 'desktop'];
const noop = () => undefined;

const batchRows: BatchRow[] = [
  { batch: 1, items: '5 item', commit: 'a41f9c2', tokens: '78,4 rb', duration: '21 mnt' },
  { batch: 2, items: '5 item', commit: 'c0b77d1', tokens: '91,0 rb', duration: '29 mnt' },
  { batch: 3, items: '5 item', commit: '19e3a58', tokens: '84,2 rb', duration: '33 mnt' },
  { batch: 4, items: '5 item', commit: '7d20be4', tokens: '88,9 rb', duration: '27 mnt' },
  { batch: 5, items: '4 item', commit: 'e5518aa', tokens: '69,5 rb', duration: '24 mnt' },
];
const evidenceRows: EvidenceRow[] = [
  { title: 'Layar Riwayat, 1440', kind: 'Screenshot', agent: 'ui-designer', note: 'Daftar run dengan saringan proyek, status, dan pencarian.' },
  { title: 'Tes daftar run', kind: 'Hasil tes', agent: 'be', note: '18 lulus, 0 gagal: paginasi dan saringan.' },
  { title: 'Audit layar Riwayat', kind: 'Ringkasan', agent: 'qa', note: 'Tanpa temuan tinggi atau sedang.' },
];
const doneAgents: AgentRow[] = [
  { id: 'orkestrator', name: 'orkestrator', status: 'done' },
  { id: 'be', name: 'be', status: 'done' },
  { id: 'fe', name: 'fe', status: 'done', statusText: 'Selesai · 2 putaran' },
  { id: 'ui-designer', name: 'ui-designer', status: 'done' },
  { id: 'qa', name: 'qa', status: 'done' },
  { id: 'cyber', name: 'cyber', status: 'done' },
];
const sessionAgents: AgentRow[] = [
  { id: 'sesi-utama', name: 'sesi utama', status: 'ask', item: 'Izin Bash git status' },
  { id: 'explore', name: 'Explore', status: 'run', item: 'Membaca struktur folder' },
  { id: 'code-reviewer', name: 'code-reviewer', status: 'run', item: 'Memeriksa perubahan terakhir' },
];

const HISTORY_ITEMS: ChatItem[] = [
  { kind: 'agent', id: 'h1', from: 'orkestrator', time: '11.26', body: <p>Milestone UI selesai. 24 item, 5 batch.</p> },
  { kind: 'agent', id: 'h2', from: 'fe', time: '11.20', body: <p>Layar Riwayat dan Review sudah tersambung.</p> },
  { kind: 'system', id: 'h3', variant: 'batch', text: 'Batch 5 selesai · 4 item · 69,5 rb', detail: [{ label: 'Item', value: '4 item' }, { label: 'Commit', value: 'e5518aa' }, { label: 'Durasi', value: '24 mnt' }] },
  { kind: 'system', id: 'h4', variant: 'info', text: 'Milestone UI disetujui · kamu, 4 Nov 11.26' },
];
const SESSION_ITEMS: ChatItem[] = [
  { kind: 'permission', id: 's0', from: 'sesi utama', tool: 'Bash', command: '', why: '', resolved: { text: 'Izin Bash npm test · Dijawab dari desktop', tone: 'ok' } },
  { kind: 'agent', id: 's1', from: 'sesi utama', time: '10.41', body: <p>Saya mulai memeriksa struktur folder.</p> },
  { kind: 'permission', id: 's2', from: 'sesi utama', tool: 'Bash', command: 'git status', why: 'Minta menjalankan perintah di flow-viewer.' },
];

/** Chat run lama atau sesi desktop. Run lama: baca saja (tanpa kotak ketik dan tombol jawab). Sesi desktop: izin tanpa "Selalu setujui", pesan tidak bisa dikirim. */
function VariantChat({ history, agentId, tabs }: { history: boolean; agentId: string | null; tabs: boolean }) {
  const [items, setItems] = useState<ChatItem[]>(history ? HISTORY_ITEMS : SESSION_ITEMS);
  const [tab, setTab] = useState<SideTab>('chat');
  useEffect(() => { if (agentId && tabs) setTab('detail'); }, [agentId, tabs]);
  const resolve = (id: string, text: string, tone: 'ok' | 'no' = 'ok') =>
    setItems((xs) => xs.map((x) => (x.id === id && 'resolved' in x ? { ...x, resolved: { text, tone } } : x)) as ChatItem[]);
  const actions: ChatActions = {
    answerQuestion: noop, always: noop, approveMilestone: noop, editMilestone: noop, answerDecision: noop,
    allow: (id) => resolve(id, 'Izin Bash git status · Disetujui · kamu, 10.44'),
    deny: (id, r) => resolve(id, `Izin Bash git status · Ditolak${r ? `: ${r}` : ''}`, 'no'),
  };
  const waiting = items.filter((x) => x.kind === 'permission' && !x.resolved).length;
  return (
    <ChatPanel
      tabs={tabs} tab={tab} onTabChange={setTab} items={items} actions={actions} waiting={waiting}
      readOnly={history ? 'Tanpa kotak ketik dan tombol jawab.' : undefined} noAlways={!history}
      composer={{ mode: history ? 'done' : 'desktop', value: '', onChange: noop, onSend: noop }}
      detail={<AgentDetail agent={agentData[agentId ?? 'fe'] ?? null} />}
    />
  );
}

function DoneMap() {
  const xs = [64, 192, 320, 448, 576, 704];
  return (
    <svg viewBox="0 0 768 130" role="img" aria-label="Peta akhir: orkestrator, be, fe, ui-designer, qa, dan cyber selesai.">
      <path className="trk done" d="M64 50 H704" />
      {doneAgents.map((a, i) => <Station key={a.id} x={xs[i]} y={50} status="done" name={a.name} statusText={a.statusText} />)}
    </svg>
  );
}
function SessionMap() {
  return (
    <svg viewBox="0 0 712 240" role="img" aria-label="Sesi desktop: sesi utama butuh kamu; Explore dan code-reviewer jalan.">
      <path className="trk live" d="M120 120 C 200 120 220 70 320 70 H560" />
      <path className="trk live" d="M120 120 C 200 120 220 170 320 170 H560" />
      <circle className="train" cx="200" cy="100" r="3" />
      <circle className="train b" cx="200" cy="140" r="3" />
      <Station x={120} y={120} status="ask" name="sesi utama" />
      <Station x={560} y={70} status="run" name="Explore" labelAbove />
      <Station x={560} y={170} status="run" name="code-reviewer" />
    </svg>
  );
}

function useNarrow() {
  const q = '(max-width: 899px)';
  const [n, setN] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q); const f = () => setN(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return n;
}

function VariantDemo({ keadaan, mobile }: { keadaan: string; mobile: boolean }) {
  const [sel, setSel] = useState<string | null>(null);
  const [stopOpen, setStopOpen] = useState(false);
  const [phase, setPhase] = useState<RunPhase>('run');
  if (keadaan === 'riwayat-run-tidak-ditemukan') return <RunNotFound onBack={noop} />;
  if (keadaan === 'riwayat-run') {
    const topBar: TopBarProps = {
      name: 'Lanjut backlog, fase 1 sampai milestone UI', parentName: 'toconnect', phase: 'done', readOnly: true, onBack: noop,
      milestone: { name: 'UI', done: 24, total: 24, batch: 'batch 5' }, tokens: '412 rb token', duration: '2 j 14 mnt',
      facts: [{ label: 'Milestone', value: 'UI · 24/24' }, { label: 'Batch', value: '5' }, { label: 'Token', value: '412 rb' },
        { label: 'Durasi', value: '2 j 14 mnt' }, { label: 'Model', value: 'Opus' }, { label: 'Mulai', value: '4 Nov 09.12' }],
    };
    const note = <>Tim <b>Fullstack</b><Sep />Orkestrator <b>Opus</b></>;
    if (mobile) {
      return (
        <MobileProjectView
          variant="history" phase="done" topBar={topBar} metaExtra="Opus"
          banner={{ text: 'Bukan run terakhir proyek.', action: { label: 'Buka run terakhir proyek ›', onClick: noop } }}
          agents={{ agents: doneAgents, teamNote: note }}
          chat={<VariantChat history agentId={null} tabs={false} />}
          extraTabs={[
            { id: 'batch', label: 'Batch', content: <BatchHistory rows={batchRows} note="Token = masuk + keluar + cache tulis." /> },
            { id: 'bukti', label: 'Bukti', content: <EvidenceList rows={evidenceRows} /> },
          ]}
        />
      );
    }
    return (
      <ProjectView
        variant="history" phase="done" topBar={topBar}
        banner={{ text: 'Run lama dari Riwayat, hanya bisa dibaca. Ini bukan run terakhir proyek ini.', action: { label: 'Buka run terakhir proyek', onClick: noop } }}
        agents={{ agents: doneAgents, selectedId: sel, onSelect: setSel, heading: 'Agent (6)', teamNote: note }}
        defaultTab="batch"
        tabs={[
          { id: 'peta', label: 'Peta akhir', content: <><div className="pv-map__canvas"><DoneMap /></div><p className="pv-map__caption">Peta akhir: keadaan akhir run, tanpa kereta bergerak.</p></> },
          { id: 'batch', label: 'Riwayat batch', content: <BatchHistory rows={batchRows} note="Token = masuk + keluar + cache tulis." /> },
          { id: 'bukti', label: 'Bukti', content: <EvidenceList rows={evidenceRows} /> },
        ]}
        chat={<VariantChat history agentId={sel} tabs />}
      />
    );
  }
  // Sesi desktop
  const topBar: TopBarProps = {
    name: 'flow-viewer', path: 'ryama-kit › plugins › flow-viewer', phase, fromDesktop: true, noPause: true,
    tokens: '156 rb token', duration: '38 mnt', waiting: 1, onJumpWaiting: () => setSel('sesi-utama'), onBack: noop, stopOpen,
    onStopRequest: () => setStopOpen(true), onStopCancel: () => setStopOpen(false),
    onStopConfirm: () => { setStopOpen(false); setPhase('stopped'); },
  };
  const note = <>Sesi desktop: satu sesi utama,<br />tanpa milestone dan tim.</>;
  if (mobile) {
    return <MobileProjectView variant="desktop" phase={phase} topBar={topBar} agents={{ agents: sessionAgents, teamNote: note }} chat={<VariantChat history={false} agentId={null} tabs={false} />} />;
  }
  return (
    <ProjectView
      variant="desktop" phase={phase} topBar={topBar}
      agents={{ agents: sessionAgents, selectedId: sel, onSelect: setSel, heading: 'Agent (3)', teamNote: note }}
      mapTitle="Agent sesi" mapNote="Sesi utama dan 2 subagent" map={<SessionMap />}
      mapCaption="Tanpa milestone, batch, dan timeline untuk sesi desktop."
      chat={<VariantChat history={false} agentId={sel} tabs />}
    />
  );
}

/** layar=proyek: keadaan varian (riwayat-run | riwayat-run-tidak-ditemukan | desktop) atau keadaan layar proyek biasa. Lebar < 900 memakai tata letak HP. */
export function ProjectDemo({ keadaan }: { keadaan: string }) {
  const narrow = useNarrow();
  return VARIAN.includes(keadaan) ? <VariantDemo keadaan={keadaan} mobile={narrow} /> : <LiveProjectDemo keadaan={keadaan} />;
}
export function MobileProjectDemo({ keadaan }: { keadaan: string }) {
  return VARIAN.includes(keadaan) ? <VariantDemo keadaan={keadaan} mobile /> : <LiveMobileProjectDemo keadaan={keadaan} />;
}
