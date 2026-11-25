import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Project } from '../../../../src/contract/projects.js';
import type { Team } from '../../../../src/contract/teams.js';
import { PageHead } from '../../ui/screens/AppShell.js';
import { MobileProjectView } from '../../ui/project/MobileProjectView.js';
import { useIsMobile } from '../hooks/useIsMobile.js';
import { ProjectView } from '../../ui/project/ProjectView.js';
import { api, ApiError } from '../api.js';
import { useRunStream } from '../hooks/useRunStream.js';
import { agentStates } from '../lib/agentStates.js';
import { agentRows, isDesktopRun, phaseOf, sessionTeam, SESSION_NOTE, topBarStats } from '../lib/projectScreen.js';
import { canContinue, topBarStatusText } from '../lib/answers.js';
import { displayPath } from '../lib/projectList.js';
import { allowedActions } from '../lib/runState.js';
import { toDetailData } from '../lib/agentDetail.js';
import type { AgentDetail as AgentDetailResp } from '../../../../src/contract/messages.js';
import type { SideTab } from '../../ui/chat/ChatPanel.js';
import { AgentDetail } from '../../ui/chat/AgentDetail.js';
import { ChatContainer } from './ChatContainer.js';
import { FlowMap } from './FlowMap.js';
import { MapPane } from './MapPane.js';

/** Layar proyek /proyek/:id: run aktif atau terakhir lewat SSE. Peta dan Chat menyusul (item lain). UX 6.2. */
export function ProjectContainer() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [qs] = useSearchParams();
  const mobile = useIsMobile();
  const projectQ = useQuery({ queryKey: ['project', id], queryFn: () => api<Project>('GET', `/api/projects/${encodeURIComponent(id)}`), refetchOnWindowFocus: true });
  const project = projectQ.data;
  const { state, status } = useRunStream(project?.latestRunId ?? null);
  const run = state.run;
  const desktop = isDesktopRun(run as { origin?: string } | null);
  const teamId = (run as { teamId?: string | null } | null)?.teamId ?? project?.teamId ?? null;
  const teamQ = useQuery({ queryKey: ['team', teamId], queryFn: () => api<Team>('GET', `/api/teams/${teamId}`), enabled: !!teamId && !desktop });

  const [now, setNow] = useState(() => Date.now());
  const [stopOpen, setStopOpen] = useState(false);
  const [selected, setSelected] = useState<string | null>(() => qs.get('agent'));
  const [tab, setTab] = useState<SideTab>(() => (qs.get('tab') === 'detail' ? 'detail' : 'chat'));
  const pick = (aid: string) => { setSelected(aid); setTab('detail'); };
  const detailQ = useQuery({
    queryKey: ['agent', run?.id, selected], enabled: !!run && !!selected,
    queryFn: () => api<AgentDetailResp>('GET', `/api/runs/${run!.id}/agents/${encodeURIComponent(selected!)}`),
    refetchInterval: 5000,
  });
  // Progres bar atas datang dari ringkasan proyek: segarkan saat batch atau milestone berubah.
  const qc = useQueryClient();
  const progressKey = `${state.batches.map((b) => `${b.id}${b.endedAt ?? ''}`).join()}|${state.milestone?.status ?? ''}`;
  useEffect(() => { if (progressKey !== '|') qc.invalidateQueries({ queryKey: ['project', id] }); }, [progressKey, qc, id]);
  const live = run && phaseOf(run) !== 'stopped';
  useEffect(() => { if (!live) return; const t = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(t); }, [live]);

  const control = useMutation({
    mutationFn: (action: 'pause' | 'resume' | 'stop') => api('POST', `/api/runs/${run!.id}/${action}`),
    onSettled: () => setStopOpen(false),
  });

  const resumeRun = useMutation({ mutationFn: () => api('POST', `/api/runs/${run!.id}/continue`, {}) });

  const agents = useMemo(() => {
    const team = desktop ? (sessionTeam(state.activities) as unknown as Team) : teamQ.data ?? ({ agents: [], orchestrator: { id: '', label: '' }, flow: { nodes: [], edges: [] } } as unknown as Team);
    return agentRows(agentStates(team, state.activities, state.messages, run), state.activities);
  }, [teamQ.data, desktop, state.activities, state.messages, run]);

  if (!project && projectQ.isPending) return <><PageHead title="Proyek" /><p role="status">Memuat proyek…</p></>;
  if (!project) {
    const gone = projectQ.error instanceof ApiError && projectQ.error.status === 404;
    return (
      <><PageHead title="Proyek" />
        <div role="alert">
          <p>{gone ? 'Proyek ini tidak ditemukan.' : projectQ.error.message}</p>
          {gone ? <Link to="/">Kembali ke daftar proyek</Link> : <button type="button" className="btn" onClick={() => projectQ.refetch()}>Coba lagi</button>}
        </div></>
    );
  }
  if (!project.latestRunId) {
    return <><PageHead title={project.name} sub={displayPath(project.relPath)} subMono /><p>Belum ada run di proyek ini.</p><Link to={`/baru?folder=${encodeURIComponent(project.path)}`}>Mulai run baru</Link></>;
  }
  if (!run) {
    return (
      <><PageHead title={project.name} sub={displayPath(project.relPath)} subMono />
        <p role="status">{status === 'reconnecting' ? 'Menyambung ulang ke server…' : 'Memuat run…'}</p></>
    );
  }

  const row = agents.find((a) => a.id === selected);
  const detailPane = !selected || !row ? <AgentDetail agent={null} />
    : detailQ.data ? <AgentDetail agent={toDetailData(row, detailQ.data, row.id === teamQ.data?.orchestrator.id)} />
    : detailQ.isError ? <div role="alert"><p>{detailQ.error.message}</p><button type="button" className="btn" onClick={() => detailQ.refetch()}>Coba lagi</button></div>
    : <p role="status">Memuat detail agent…</p>;
  const phase = phaseOf(run);
  const stats = topBarStats(run, now, desktop);
  // Run lama tanpa milestone sendiri: pakai milestone aktif proyek selama run belum berakhir (deret item + batch tetap tampil).
  const pm = project.milestone;
  const milestone = desktop ? undefined : stats.milestone ?? (pm && phase !== 'stopped' ? { name: pm.name, done: pm.done, total: pm.total, batch: pm.batch ?? undefined } : undefined);
  const command = (run as { title?: string }).title ?? run.prompt;
  const can = allowedActions(run.status, run.sessionId);
  const ask = (a: 'pause' | 'resume' | 'stop') => control.mutate(a);
  return (
    <>
      {status === 'reconnecting' && <p role="status">Koneksi terputus, menyambung ulang…</p>}
      {control.isError && <p role="alert">{control.error.message}</p>}
      {resumeRun.isError && <p role="alert">{resumeRun.error.message}</p>}
      {mobile ? (
        <MobileProjectView variant={desktop ? 'desktop' : 'live'}
        topBar={{
          name: project.name, path: displayPath(project.relPath), phase,
          statusText: topBarStatusText(run, project.limitResetAt),
          milestone, freeText: milestone || desktop ? undefined : command, command, onBack: () => navigate('/'),
          tokens: stats.tokens, duration: stats.duration, waiting: stats.waiting,
          noPause: desktop, fromDesktop: desktop,
          onPause: can.pause && !desktop ? () => ask('pause') : undefined,
          onResume: can.resume && !desktop ? () => ask('resume') : undefined,
          children: <>
            {run.model && <span>Model {run.model.charAt(0).toUpperCase()}{run.model.slice(1)}</span>}
            {canContinue(run, run.id === project.latestRunId) && <button type="button" className="btn btn--primary" disabled={resumeRun.isPending} onClick={() => resumeRun.mutate()}>Lanjutkan</button>}
          </>,
          stopOpen, onStopRequest: () => setStopOpen(true), onStopCancel: () => setStopOpen(false), onStopConfirm: () => ask('stop'),
        }}
          agents={{ agents, teamNote: desktop ? SESSION_NOTE : teamQ.data ? `Tim ${teamQ.data.name}` : undefined }}
        chat={
          <ChatContainer run={run} messages={state.messages} tools={state.tools} batches={state.batches} latestRunId={project.latestRunId} projectId={project.id} projectPath={project.path} limitResetAt={project.limitResetAt}
            tab={tab} onTabChange={setTab} waiting={stats.waiting} detail={detailPane} tabs={false} />
        }
        />
      ) : (
      <ProjectView variant={desktop ? 'desktop' : 'live'}
        topBar={{
          name: project.name, path: displayPath(project.relPath), phase,
          statusText: topBarStatusText(run, project.limitResetAt),
          milestone, freeText: milestone || desktop ? undefined : command, command, onBack: () => navigate('/'),
          tokens: stats.tokens, duration: stats.duration, waiting: stats.waiting,
          noPause: desktop, fromDesktop: desktop,
          onPause: can.pause && !desktop ? () => ask('pause') : undefined,
          onResume: can.resume && !desktop ? () => ask('resume') : undefined,
          children: <>
            {run.model && <span>Model {run.model.charAt(0).toUpperCase()}{run.model.slice(1)}</span>}
            {canContinue(run, run.id === project.latestRunId) && <button type="button" className="btn btn--primary" disabled={resumeRun.isPending} onClick={() => resumeRun.mutate()}>Lanjutkan</button>}
          </>,
          stopOpen, onStopRequest: () => setStopOpen(true), onStopCancel: () => setStopOpen(false), onStopConfirm: () => ask('stop'),
        }}
        agents={{ agents, selectedId: selected, onSelect: pick, teamNote: desktop ? SESSION_NOTE : teamQ.data ? `Tim ${teamQ.data.name}` : undefined }}
        mapTitle={desktop ? 'Agent sesi' : undefined} mapCaption={desktop ? 'Tanpa milestone, batch, dan timeline untuk sesi desktop.' : undefined}
        map={desktop ? <FlowMap flow={sessionTeam(state.activities).flow} rows={agents} selectedId={selected} onSelect={pick} />
          : teamQ.data
          ? <MapPane graph={<FlowMap flow={teamQ.data.flow} rows={agents} selectedId={selected} onSelect={pick} />} activities={state.activities} now={now} selectedId={selected} onSelect={pick} />
          : teamQ.isError ? <p role="alert">Alur tim tidak bisa dimuat. <button type="button" className="btn" onClick={() => teamQ.refetch()}>Coba lagi</button></p> : <p role="status">Memuat alur tim…</p>}
        chat={
          <ChatContainer run={run} messages={state.messages} tools={state.tools} batches={state.batches} latestRunId={project.latestRunId} projectId={project.id} projectPath={project.path} limitResetAt={project.limitResetAt}
            tab={tab} onTabChange={setTab} waiting={stats.waiting} detail={detailPane} />
        }
      />
      )}
    </>
  );
}
