import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useQueries, useQuery } from '@tanstack/react-query';
import type { z } from 'zod';
import type { RunDetail, AgentDetail as AgentDetailResp } from '../../../../src/contract/messages.js';
import type { Team } from '../../../../src/contract/teams.js';
import { PageHead } from '../../ui/screens/AppShell.js';
import { AgentDetail } from '../../ui/chat/AgentDetail.js';
import { ChatPanel, type ChatActions, type SideTab } from '../../ui/chat/ChatPanel.js';
import { MobileProjectView } from '../../ui/project/MobileProjectView.js';
import { BatchHistory, EvidenceList, ProjectView, RunNotFound, type PanelTab } from '../../ui/project/ProjectView.js';
import type { TopBarProps } from '../../ui/project/TopBar.js';
import { api } from '../api.js';
import { useIsMobile } from '../hooks/useIsMobile.js';
import { useProjects } from '../hooks/useProjects.js';
import { agentStates } from '../lib/agentStates.js';
import { toDetailData } from '../lib/agentDetail.js';
import { agentNames, archiveBanner, batchRows, evidenceRows, freezeCards, isNotFound, runFacts, runTitle, settleArchive } from '../lib/archiveRun.js';
import { panelItems, topBarStatusText } from '../lib/answers.js';
import { formatDuration, formatTokens, countTokens } from '../lib/format.js';
import { agentRows, phaseOf, sessionTeam } from '../lib/projectScreen.js';
import { FlowMap } from './FlowMap.js';

const noop = () => undefined;
// Run lama baca saja: tidak ada kartu yang bisa dijawab; ChatPanel readOnly menyembunyikan kotak ketik.
const ACTIONS: ChatActions = { answerQuestion: noop, always: noop, approveMilestone: noop, editMilestone: noop, answerDecision: noop, allow: noop, deny: noop };

/** Run lama /riwayat/:runId (UX T7, PRD F12): data dari GET /api/runs/:id, tanpa SSE dan tanpa kendali. */
export function ArchiveRunContainer() {
  const { runId = '' } = useParams();
  const navigate = useNavigate();
  const mobile = useIsMobile();
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<SideTab>('chat');
  const board = useProjects().data;

  const q = useQuery({ queryKey: ['archive-run', runId], queryFn: () => api<z.infer<typeof RunDetail>>('GET', `/api/runs/${encodeURIComponent(runId)}`), retry: false });
  const d = q.data;
  const names = useMemo(() => (d ? agentNames(d.activities) : []), [d]);
  const detailQs = useQueries({
    queries: names.map((n) => ({ queryKey: ['agent', runId, n], queryFn: () => api<AgentDetailResp>('GET', `/api/runs/${encodeURIComponent(runId)}/agents/${encodeURIComponent(n)}`) })),
  });

  if (q.isPending) return <><PageHead title="Run lama" /><p role="status">Memuat run…</p></>;
  if (!d) {
    if (isNotFound(q.error)) return <RunNotFound onBack={() => navigate('/riwayat')} />;
    return <><PageHead title="Run lama" /><div role="alert"><p>{q.error.message}</p><button type="button" className="btn" onClick={() => q.refetch()}>Coba lagi</button></div></>;
  }

  const { run, messages, batches, milestone, activities, isLatest } = settleArchive(d);
  const project = board?.projects.find((p) => p.path === run.project);
  const latestHref = project ? `/proyek/${project.id}` : null;
  const banner = archiveBanner(isLatest, latestHref);
  const flow = sessionTeam(activities);
  const rows = agentRows(agentStates(flow as unknown as Team, activities, messages as Parameters<typeof agentStates>[2], run), activities);
  const row = rows.find((a) => a.id === selected);
  const detailIdx = names.indexOf(selected ?? '');
  const detailQ = detailIdx >= 0 ? detailQs[detailIdx] : undefined;
  const detailPane = !row ? <AgentDetail agent={null} />
    : detailQ?.data ? <AgentDetail agent={toDetailData(row, detailQ.data, row.id === flow.orchestrator.id)} />
    : detailQ?.isError ? <div role="alert"><p>{detailQ.error.message}</p><button type="button" className="btn" onClick={() => detailQ.refetch()}>Coba lagi</button></div>
    : detailQ ? <p role="status">Memuat detail agent…</p> : <AgentDetail agent={null} />;

  const evPending = detailQs.some((x) => x.isPending);
  const evFailed = detailQs.find((x) => x.isError);
  const ev = evidenceRows(names.flatMap((agent, i) => (detailQs[i]?.data ? [{ agent, evidence: detailQs[i].data!.evidence }] : [])));
  const evidenceTab = evFailed ? <div role="alert"><p>Bukti tidak bisa dimuat. {evFailed.error!.message}</p><button type="button" className="btn" onClick={() => detailQs.forEach((x) => x.isError && x.refetch())}>Coba lagi</button></div>
    : evPending ? <p role="status">Memuat bukti…</p>
    : ev.length === 0 ? <p>Run ini tidak punya bukti.</p> : <EvidenceList rows={ev} />;
  const bRows = batchRows(batches);
  const batchTab = bRows.length === 0 ? <p>Run ini tidak punya batch.</p> : <BatchHistory rows={bRows} note="Token = masuk + keluar + cache tulis." />;

  const phase = run.status === 'done' ? 'done' : phaseOf(run);
  const title = runTitle(run as { title?: string; prompt: string });
  const topBar: TopBarProps = {
    name: title, parentName: run.projectName, phase, readOnly: true, statusText: topBarStatusText(run, null),
    onBack: () => navigate(project ? `/proyek/${project.id}` : '/riwayat'),
    tokens: run.tokens ? `${formatTokens(countTokens(run.tokens))} token` : undefined,
    duration: run.durationMs == null ? undefined : formatDuration(run.durationMs),
    facts: runFacts(run, batches, milestone),
  };
  const items = freezeCards(panelItems(messages, [], new Set(), batches));
  const chat = (tabs: boolean) => (
    <ChatPanel tabs={tabs} tab={tab} onTabChange={setTab} items={items} actions={ACTIONS} waiting={0} detail={detailPane}
      readOnly="Tanpa kotak ketik dan tombol jawab."
      composer={{ mode: 'done', value: '', onChange: noop, onSend: noop }} />
  );
  const bannerProp = { text: banner.text, action: banner.href ? { label: 'Buka run terakhir proyek', onClick: () => navigate(banner.href!) } : undefined };
  const lower: PanelTab[] = [{ id: 'batch', label: 'Riwayat batch', content: batchTab }, { id: 'bukti', label: 'Bukti', content: evidenceTab }];

  if (mobile) {
    return (
      <MobileProjectView variant="history" phase={phase} topBar={topBar} banner={bannerProp} metaExtra={run.model ?? undefined}
        agents={{ agents: rows }} chat={chat(false)}
        extraTabs={[{ id: 'batch', label: 'Batch', content: batchTab }, lower[1]]} />
    );
  }
  const pick = (id: string) => { setSelected(id); setTab('detail'); };
  return (
    <ProjectView variant="history" phase={phase} topBar={topBar} banner={bannerProp}
      agents={{ agents: rows, selectedId: selected, onSelect: pick, heading: `Agent (${rows.length})` }}
      defaultTab="batch"
      tabs={[
        { id: 'peta', label: 'Peta akhir', content: <><div className="pv-map__canvas"><FlowMap flow={flow.flow} rows={rows} selectedId={selected} onSelect={pick} /></div><p className="pv-map__caption">Peta akhir: keadaan akhir run, tanpa kereta bergerak.</p></> },
        ...lower,
      ]}
      chat={chat(true)} />
  );
}
