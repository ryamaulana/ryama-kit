import { useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import type { Batch, Message, MessageV2, ToolEvent } from '../../../../src/contract/messages.js';
import type { Run } from '../../../../src/contract/runs.js';
import { ChatPanel, type ChatActions, type SideTab } from '../../ui/chat/ChatPanel.js';
import { api, ApiError } from '../api.js';
import { isDesktopRun, SESSION_MAIN } from '../lib/projectScreen.js';
import { EDIT_MILESTONE_PREFIX, answerFailure, decisionAnswer, milestoneAnswer, sendFailureText, canContinue, composerMode, panelItems, permissionAnswer, questionAnswer, runNotice } from '../lib/answers.js';

interface Props {
  run: Run; messages: (Message | MessageV2)[]; tools: ToolEvent[]; batches: Batch[];
  /** id run terakhir proyek; beda dengan run ini = Baca saja. */
  latestRunId: string | null; projectId: string; projectPath: string; limitResetAt: string | null;
  tab: SideTab; onTabChange: (t: SideTab) => void; waiting: number; detail: ReactNode; tabs?: boolean;
}

/** Chat layar proyek: jawab kartu pertanyaan, kotak ketik (draf per run), banner Baca saja. UX 5b. */
export function ChatContainer({ run, messages, tools, batches, latestRunId, projectId, projectPath, limitResetAt, tab, onTabChange, waiting, detail, tabs }: Props) {
  const navigate = useNavigate();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [conflicts, setConflicts] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const byId = useRef(new Map<string, Message | MessageV2>());
  byId.current = new Map(messages.map((m) => [m.id, m]));
  const draft = drafts[run.id] ?? '';
  const readOnly = !!latestRunId && latestRunId !== run.id;

  const answer = useMutation({
    mutationFn: (v: { id: string; body: unknown }) => api('POST', `/api/runs/${run.id}/messages/${v.id}/answer`, v.body),
    onMutate: () => setError(null),
    onError: (e: ApiError, v) => {
      const f = answerFailure(e);
      if (f.resolved) setConflicts((c) => new Set(c).add(v.id)); else setError(f.text);
    },
  });
  const [undone, setUndone] = useState<ReadonlySet<string>>(new Set());
  const undo = useMutation({
    mutationFn: (ruleId: string) => api('DELETE', `/api/projects/${projectId}/rules/${ruleId}`),
    onMutate: () => setError(null),
    onSuccess: (_d, ruleId) => setUndone((u) => new Set(u).add(ruleId)),
    onError: (e: ApiError) => setError(e.message),
  });
  const resume = useMutation({
    mutationFn: () => api('POST', `/api/runs/${run.id}/continue`, {}),
    onMutate: () => setError(null),
    onError: (e: ApiError) => setError(e.message),
  });
  const decide = (id: string, decision: 'allow' | 'deny' | 'always', reason?: string) => answer.mutate({ id, body: permissionAnswer(decision, reason) });
  const send = useMutation({
    mutationFn: (text: string) => api('POST', `/api/runs/${run.id}/messages`, { text }),
    onMutate: () => setError(null),
    // Teks dikosongkan hanya setelah server menerima; ditolak = teks tetap di kotak.
    onSuccess: () => setDrafts((d) => ({ ...d, [run.id]: '' })),
    onError: (e: ApiError) => setError(sendFailureText(e)),
  });

  const isDesktop = isDesktopRun(run);
  const actions: ChatActions = {
    approveMilestone: (id) => answer.mutate({ id, body: milestoneAnswer() }),
    // Ubah = isi kotak ketik; pesan pemilik dikirim lewat Kirim (server mengubah usulan).
    editMilestone: () => setDrafts((d) => ({ ...d, [run.id]: EDIT_MILESTONE_PREFIX })),
    answerDecision: (id, a) => answer.mutate({ id, body: decisionAnswer(a) }),
    allow: (id) => decide(id, 'allow'), deny: (id, r) => decide(id, 'deny', r), always: (id) => { if (!isDesktop) decide(id, 'always'); }, // sesi desktop: server menolak aturan
    answerQuestion: (id, byIndex) => { const m = byId.current.get(id); if (m) answer.mutate({ id, body: questionAnswer(m, byIndex) }); },
  };
  const notice = runNotice(run, limitResetAt);
  const items = [...panelItems(messages, tools, conflicts, batches), ...(notice ? [notice] : [])].map((raw) => {
    // Sesi desktop tidak punya orkestrator tim: kartu menyebut "sesi utama" (sama dengan peta dan kolom agent).
    const it = isDesktop && 'from' in raw && raw.from === 'orkestrator' ? { ...raw, from: SESSION_MAIN } : raw;
    if (it.kind !== 'system') return it;
    const { ruleId, continueRun, ...rest } = it;
    if (ruleId && !undone.has(ruleId)) return { ...rest, action: { label: 'Batalkan', onClick: () => undo.mutate(ruleId) } };
    if (continueRun && canContinue(run, !readOnly)) return { ...rest, action: { label: 'Lanjutkan', onClick: () => resume.mutate() } };
    return rest;
  });
  const mode = composerMode(run.status, run.sessionId, isDesktop ? 'desktop' : undefined);

  return (
    <>
      {error && <p role="alert">{error}</p>}
      <ChatPanel
        tab={tab} onTabChange={onTabChange} items={items} waiting={waiting} actions={actions} detail={detail} tabs={tabs}
        noAlways={mode === 'desktop'}
        readOnly={readOnly ? 'Ini run lama, tidak bisa dikirimi pesan.' : undefined}
        composer={{
          mode, value: draft, sending: send.isPending,
          onChange: (v) => setDrafts((d) => ({ ...d, [run.id]: v })),
          onSend: () => send.mutate(draft.trim()),
          onNewRun: () => navigate(`/baru?folder=${encodeURIComponent(projectPath)}`),
        }}
      />
      {readOnly && <Link to={`/proyek/${projectId}`}>Buka run terakhir</Link>}
    </>
  );
}
