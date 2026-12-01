// Seam: createApp penuh. Hook HTTP (/hook/desktop = sesi terminal, /hook/:token = sesi dashboard) -> GET /api/buildings/:id.
// Menangkap: createSkills terpasang, berkas agent plugin ditemukan, penghuni/tamu tersimpan di Store, tamu pergi saat pemanggilan/giliran/proses berakhir
//   dan saat server mulai ulang, transkrip di luar akar transkrip tidak dibaca.
// Terlewat: claude asli (bentuk hook), plugin marketplace di luar teamDirs, tampilan klien.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Harness } from '../src/harness/index.js';
import { projectId } from '../src/projects.js';
import { createApp } from '../src/server.js';
import { Store } from '../src/store/index.js';
import { FAKE, tmpProject, waitFor } from './helpers.js';

const put = (file: string, text: string) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, text); };
const skillMd = (opening: string) => `---\nname: x\ndescription: x\n---\n${opening}\n`;

function world() {
  const { root, dir } = tmpProject('app');
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-skill-'));
  const teams = path.join(base, 'teams'), home = path.join(base, 'home'), transcripts = path.join(base, 'projects');
  const plug = path.join(teams, 'fullstack-dev');
  put(path.join(plug, 'agents', 'be.md'), '---\nname: be\ndescription: Backend\nskills: [fullstack-dev:alpha, beta, gamma]\n---\nisi\n');
  put(path.join(plug, 'crew', 'team.json'), JSON.stringify({
    schema: 1, id: 'fullstack', name: 'Fullstack', agentDirs: ['agents'], orchestrator: { id: 'orkestrator', label: 'Orkestrator' },
    flow: { nodes: ['be'], edges: [] }, commands: [{ id: 'bebas', label: 'Bebas', kind: 'session', template: '{prompt}', needsText: true, placeholder: 'Apa?' }],
    backlog: { file: 'docs/backlog.json', cli: ['node', '{home}/x.js'] }, milestoneKinds: ['Akhir'], evidence: { contract: 'SKILL.md', dir: 'docs/bukti' },
  }));
  put(path.join(plug, 'skills', 'alpha', 'SKILL.md'), skillMd('# Alpha Rules'));
  put(path.join(plug, 'skills', 'beta', 'SKILL.md'), skillMd('# Beta Rules')); // terdaftar, tidak termuat
  put(path.join(home, 'gamma', 'SKILL.md'), skillMd('Gamma opening line.'));
  const loaded = JSON.stringify({ type: 'user', message: { content: '# Alpha Rules\nGamma opening line.' } }) + '\n';
  const mainTranscript = (under: string, sid: string) => {
    put(path.join(under, '-p', sid, 'subagents', 'agent-a1.jsonl'), loaded);
    return path.join(under, '-p', `${sid}.jsonl`);
  };
  const store = new Store(':memory:');
  const harness = new Harness({ store, hookBaseUrl: 'http://127.0.0.1:1', bin: process.execPath, binArgs: [FAKE], maxRuns: 1 });
  const opts = { store, harness, workRoot: root, maxRuns: 1, teamDirs: [teams], skillsHome: home, transcriptRoot: transcripts };
  const app = createApp(opts);
  const post = async (url: string, payload: object, headers: Record<string, string> = {}) => {
    const r = await app.inject({ method: 'POST', url, payload, headers });
    assert.ok(r.statusCode < 300, `${url} ${r.statusCode} ${r.body}`);
    return r.json();
  };
  const floors = async () => {
    const r = await app.inject({ method: 'GET', url: `/api/buildings/${projectId(dir)}` });
    assert.equal(r.statusCode, 200, r.body);
    const of = (agent: string) => r.json().floors.find((f: any) => f.agent === agent);
    return {
      residents: of('be').residents.map((x: any) => [x.skill, x.loadCount]),
      guests: of('be').guests.map((x: any) => x.skill), lobby: of('orkestrator').guests.map((x: any) => x.skill),
    };
  };
  const desktop = (sid: string) => (body: object) => post('/hook/desktop', { session_id: sid, cwd: dir, ...body }, { 'x-crew-hook': '1' });
  return { dir, base, transcripts, store, harness, opts, post, floors, desktop, mainTranscript };
}

const sub = { agent_id: 'a1', agent_type: 'fullstack-dev:be' };
const skillCall = (useId: string, skill: string, extra: object = {}) =>
  ({ hook_event_name: 'PreToolUse', tool_name: 'Skill', tool_use_id: useId, tool_input: { skill }, ...extra });
const skillPost = (useId: string, extra: object = {}) => ({ hook_event_name: 'PostToolUse', tool_name: 'Skill', tool_use_id: useId, tool_input: {}, ...extra });

async function invocation(w: ReturnType<typeof world>, send: (b: object) => Promise<unknown>, transcript_path: string) {
  await send({ hook_event_name: 'SubagentStart', ...sub });
  await send(skillCall('u1', 'fullstack-dev:alpha', sub));
  await send(skillPost('u1', sub));
  await send(skillCall('u2', 'beta'));
  await send(skillCall('u2', 'beta')); // hook ganda tidak menggandakan tamu dan tidak melempar
  await send(skillPost('u2'));
  const during = await w.floors();
  assert.deepEqual(during.guests, ['alpha']); // tetap tamu selama pemanggilan agent (PRD F3), walau alat Skill sudah selesai
  assert.deepEqual(during.lobby, ['beta']);
  await send({ hook_event_name: 'SubagentStop', transcript_path, ...sub });
  const after = await w.floors();
  assert.deepEqual(after.guests, []);
  assert.deepEqual(after.residents, [['alpha', 1], ['gamma', 1]]);
  assert.deepEqual(after.lobby, ['beta']);
}

test('sesi terminal: penghuni dan tamu sampai di GET gedung; tamu lobi pergi saat giliran selesai', async () => {
  const w = world();
  const send = w.desktop('s-term');
  await send({ hook_event_name: 'SessionStart' });
  await invocation(w, send, w.mainTranscript(w.transcripts, 's-term'));
  await send({ hook_event_name: 'Stop' });
  assert.deepEqual((await w.floors()).lobby, []);
});

test('sesi dashboard: hook /hook/:token mengisi gedung; tamu pergi saat proses berakhir', async () => {
  const w = world();
  const run = await w.post('/api/runs', { project: w.dir, teamId: 'fullstack', commandId: 'bebas', prompt: '[diam]' });
  try {
    w.store.markFullstack(projectId(w.dir));
    const token = [...(w.harness as any).byToken.keys()][0]; // token hanya ada di argumen proses claude
    const send = (b: object) => w.post(`/hook/${token}`, { session_id: run.sessionId, ...b });
    await invocation(w, send, w.mainTranscript(w.transcripts, run.sessionId));
  } finally { w.harness.shutdown(); }
  await waitFor(() => w.store.listGuestVisits(projectId(w.dir), true).length === 0, 8000, 'tamu lobi pergi');
});

test('transkrip di luar akar transkrip tidak dibaca', async () => {
  const w = world();
  const send = w.desktop('s-luar');
  await send({ hook_event_name: 'SessionStart' });
  await send({ hook_event_name: 'SubagentStart', ...sub });
  await send({ hook_event_name: 'SubagentStop', transcript_path: w.mainTranscript(path.join(w.base, 'luar'), 's-luar'), ...sub });
  assert.deepEqual((await w.floors()).residents, []);
});

test('server mulai ulang: tamu sisa ditutup, penghuni bertahan', async () => {
  const w = world();
  const send = w.desktop('s-ulang');
  await send({ hook_event_name: 'SessionStart' });
  await send({ hook_event_name: 'SubagentStart', ...sub });
  await send({ hook_event_name: 'SubagentStop', transcript_path: w.mainTranscript(w.transcripts, 's-ulang'), ...sub });
  await send(skillCall('u9', 'beta'));
  assert.equal(w.store.listGuestVisits(projectId(w.dir), true).length, 1);
  const again = createApp(w.opts);
  await again.listen({ port: 0, host: '127.0.0.1' });
  try {
    assert.equal(w.store.listGuestVisits(projectId(w.dir), true).length, 0);
    assert.equal(w.store.listResidents(projectId(w.dir)).length, 2);
  } finally { await again.close(); }
});
