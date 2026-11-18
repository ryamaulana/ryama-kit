import { useState, type MouseEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import type { z } from 'zod';
import type { Project } from '../../../../src/contract/projects.js';
import type { Review } from '../../../../src/contract/review.js';
import { ReviewView } from '../../ui/screens/ReviewView.js';
import type { EvidenceBody } from '../../ui/review/EvidenceCard.js';
import { ApiError, api } from '../api.js';
import { fileUrl, loadBody } from '../lib/evidenceLoad.js';
import { formatWhen } from '../lib/projectList.js';
import { fixesBody, statusOf, summaryOf, toReviewItems } from '../lib/review.js';

/** Review milestone (/proyek/:id/review): Setujui = 2 langkah, catatan per kartu + Kirim perbaikan (UX T5, T5b; F7). */
export function ReviewContainer() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [outcome, setOutcome] = useState<'approved' | 'sent' | null>(null);
  const [announce, setAnnounce] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const projectQ = useQuery({ queryKey: ['project', id], queryFn: () => api<z.infer<typeof Project>>('GET', `/api/projects/${encodeURIComponent(id)}`) });
  const msId = projectQ.data?.readyMilestoneId ?? null;
  const reviewQ = useQuery({ queryKey: ['review', msId], enabled: !!msId, queryFn: () => api<z.infer<typeof Review>>('GET', `/api/milestones/${encodeURIComponent(msId!)}`) });
  const review = reviewQ.data;
  const bodiesQ = useQuery({
    queryKey: ['review-bodies', msId, review?.milestone.reviewRound], enabled: !!review,
    queryFn: async () => {
      const rows = review!.items.flatMap((i) => i.evidence.slice(0, 1));
      return new Map(await Promise.all(rows.map(async (e): Promise<[string, EvidenceBody]> => [e.id, await loadBody(e)])));
    },
  });
  const p = projectQ.data;
  const project = { name: p?.name ?? 'Proyek', path: (p?.relPath ?? '').split('/').join(' › '), href: `/proyek/${id}` };

  const failed = projectQ.isError ? projectQ.error : reviewQ.isError ? reviewQ.error : bodiesQ.isError ? bodiesQ.error : null;
  const gone = projectQ.isSuccess && !msId;
  const status = failed ? 'error' : gone ? 'empty' : !review || !bodiesQ.data ? 'loading' : statusOf(review, outcome);

  const act = async (path: string, body: unknown, done: 'approved' | 'sent') => {
    if (busy) return;
    setBusy(true);
    try { await api('POST', `/api/milestones/${encodeURIComponent(msId!)}/${path}`, body); setOutcome(done); setAnnounce(undefined); }
    catch (e) { setAnnounce(`Belum terkirim. ${e instanceof ApiError ? e.message : 'Coba lagi.'}`); }
    finally { setBusy(false); }
  };
  const built = review ? toReviewItems(review, bodiesQ.data ?? new Map()) : null;

  return (
    <ReviewView
      status={status} project={project}
      title={`Review · ${review?.milestone.name ?? ''}`}
      statusLabel={status === 'approved' ? `Disetujui ${formatWhen(review?.milestone.acceptedAt ?? new Date().toISOString())}` : status === 'sent' ? 'Perbaikan dikirim' : 'Siap review'}
      error={failed ? `Bukti milestone tidak bisa dimuat. ${(failed as Error).message}` : undefined}
      summary={review ? summaryOf(review) : { lead: '', rest: '' }}
      batches={built?.batches ?? []}
      notes={notes}
      doneText={status === 'approved' ? 'Milestone berikutnya diusulkan di Chat.' : 'Perbaikan sedang dikerjakan. Hasilnya kembali ke Review.'}
      onNoteSave={(item, text) => setNotes((n) => ({ ...n, [item]: text }))}
      onNoteDelete={(item) => setNotes(({ [item]: _, ...n }) => n)}
      onApprove={() => void act('approve', {}, 'approved')}
      onSendFixes={() => void act('fixes', fixesBody(notes), 'sent')}
      onRetry={() => { void projectQ.refetch(); void reviewQ.refetch(); void bodiesQ.refetch(); }}
      onOpenFile={(item) => { const f = built?.fileOf.get(item); if (f) window.open(fileUrl(f), '_blank', 'noopener'); }}
      onNavigate={(href: string, e: MouseEvent) => { e.preventDefault(); navigate(href); }}
      announce={announce}
    />
  );
}
