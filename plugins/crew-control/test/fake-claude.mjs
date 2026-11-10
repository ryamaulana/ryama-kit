// `claude` tiruan untuk tes Harness (pola skenario spike/probe.mjs). Skenario dipilih dari prompt: "[nama]".
// Meniru protokol yang dipakai spike: stream-json, control_request can_use_tool ke induk, hook PreToolUse via HTTP.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';

const args = process.argv.slice(2);
const settings = JSON.parse(args[args.indexOf('--settings') + 1]);
const hookUrl = settings.hooks.PreToolUse[0].hooks[0].url;
const out = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waiting = new Map();
const extras = [];
let n = 0;
let sc = 'ok';
let started = false;

const say = (text) => out({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text }] } });
const finish = (extra = {}) =>
  out({ type: 'result', subtype: 'success', is_error: false, usage: { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 3, cache_creation_input_tokens: 2 }, ...extra });
const askHost = (request) => {
  const id = 'h' + ++n;
  out({ type: 'control_request', request_id: id, request });
  return new Promise((r) => waiting.set(id, { r, id }));
};
// Langkah alat seperti claude asli: tool_use -> hook PreToolUse -> izin ke induk.
async function tool(name, input) {
  out({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 't' + ++n, name, input }] } });
  const h = await fetch(hookUrl, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: name, tool_input: input }),
  }).then((r) => r.json()).catch(() => ({}));
  if (h.hookSpecificOutput?.permissionDecision === 'deny') return { behavior: 'deny', message: h.hookSpecificOutput.permissionDecisionReason };
  const res = await askHost({ subtype: 'can_use_tool', tool_name: name, input });
  return res.response ?? res;
}

async function run(prompt) {
    const cwd = process.cwd();
  if (sc === 'ok') { say('halo dari fake'); finish(); }
  if (sc === 'ubah-backlog') { // agent backlog tiruan: menulis usulan baru dari docs/backlog.next.json
    fs.copyFileSync(path.join(cwd, 'docs', 'backlog.next.json'), path.join(cwd, 'docs', 'backlog.json'));
    say('usulan diubah'); finish();
  }
  if (sc === 'batch') { // `/fullstack-dev:run N --crew --milestone M` tiruan; langkah dari docs/fake-plan.json (fail, add, limit)
    const [, size, ms] = /run (\d+) --crew --milestone (\S+)/.exec(prompt);
    const planF = path.join(cwd, 'docs', 'fake-plan.json');
    const plan = fs.existsSync(planF) ? JSON.parse(fs.readFileSync(planF, 'utf8')) : [];
    const step = plan.shift() ?? {};
    if (fs.existsSync(planF)) fs.writeFileSync(planF, JSON.stringify(plan));
    if (step.limit) { say('mulai batch'); finish({ is_error: true, result: 'Claude AI usage limit reached|' + step.limit }); return; }
    const f = path.join(cwd, 'docs', 'backlog.json');
    const db = JSON.parse(fs.readFileSync(f, 'utf8'));
    // mode --crew: item checkpoint dilewati (ditanyakan dashboard), item yang `needs`-nya belum done tidak siap
    const st = new Map(db.items.map((i) => [i.id, i]));
    const open = db.items.filter((i) => (i.milestone ?? ms) === ms && !['done', 'rejected', 'parked', 'failed'].includes(i.status) && !i.checkpoint).slice(0, Number(size));
    for (const i of open) {
      if (!(i.needs ?? []).every((n) => st.get(n)?.status === 'done')) continue;
      const failed = (step.fail ?? []).includes(i.id);
      i.status = failed ? 'failed' : 'done';
      if (failed) i.lastFailure = step.reason ?? 'tes merah';
    }
    db.items = db.items.filter((i) => !(step.drop ?? []).includes(i.id));
    db.items.push(...(step.add ?? []));
    fs.writeFileSync(f, JSON.stringify(db, null, 2));
    say('batch selesai'); finish();
  }
  if (sc === 'limit') { say('mulai kerja'); finish({ is_error: true, result: 'Claude AI usage limit reached' + (process.env.FAKE_LIMIT_EPOCH ? '|' + process.env.FAKE_LIMIT_EPOCH : '') }); }
  if (sc === 'html') { say('<img src=x onerror=alert(1)> **tebal**'); finish(); }
  if (sc === 'tanya' || sc === 'cancel' || sc === 'tanya6') {
    const six = sc === 'tanya6'; // lebih dari 4 pilihan + multi-pilih
    const input = { questions: [{ question: 'Warna favorit?', header: 'Warna', multiSelect: six, options: six ? ['Merah', 'Biru', 'Hijau', 'Kuning', 'Ungu', 'Oranye'].map((label) => ({ label })) : [{ label: 'Merah', description: 'api' }, { label: 'Biru' }] }] };
    if (sc === 'cancel') {
      const p = askHost({ subtype: 'can_use_tool', tool_name: 'AskUserQuestion', input });
      await sleep(300);
      out({ type: 'control_cancel_request', request_id: 'h' + n });
      void p;
      await sleep(200);
      finish();
      return;
    }
    const res = (await askHost({ subtype: 'can_use_tool', tool_name: 'AskUserQuestion', input })).response;
    const jawab = res.updatedInput.answers['Warna favorit?'];
    fs.writeFileSync(path.join(cwd, 'jawaban.txt'), jawab);
    say('jawaban diterima: ' + jawab);
    finish();
  }
  if (sc === 'izin') {
    const r1 = await tool('Write', { file_path: 'dalam.txt', content: '1' });
    if (r1.behavior === 'allow') fs.writeFileSync(path.join(cwd, 'dalam.txt'), '1');
    const r2 = await tool('Write', { file_path: '../luar.txt', content: '2' });
    say(r2.behavior === 'allow' ? 'izin:allow' : 'izin:deny:' + r2.message);
    finish();
  }
  if (sc === 'izin-bahaya') {
    const r = await tool('Bash', { command: 'rm -rf build' });
    say(r.behavior === 'allow' ? 'bahaya:allow' : 'bahaya:deny');
    finish();
  }
  if (sc === 'pesan') {
    const t = tool('Bash', { command: 'sleep 1' });
    await sleep(1200);
    await t;
    if (extras.length) fs.writeFileSync(path.join(cwd, 'pesan.txt'), extras.join('|'));
    say('selesai menunggu');
    finish();
  }
  if (sc === 'jeda') {
    for (const f of ['a', 'b', 'c']) {
      if (f !== 'a') await sleep(400); // celah untuk menekan Jeda di antara langkah
      const r = await tool('Write', { file_path: f + '.txt', content: f });
      if (r.behavior === 'allow') fs.writeFileSync(path.join(cwd, f + '.txt'), f);
      else break;
    }
    finish();
  }
  if (sc === 'stop' || sc === 'stop-hang') {
    await tool('Bash', { command: 'ping -n 60 127.0.0.1' });
    await sleep(60000);
  }
  if (sc === 'agen-ulang') { // subagent "fe" dipanggil 3 kali dan selesai tiap kali, lalu run selesai
    for (const i of [1, 2, 3]) {
      out({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'tu' + i, name: 'Task', input: { subagent_type: 'fe', prompt: 'kerjakan ' + i, description: 'fe ' + i } }] } });
      out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tu' + i, content: 'beres', is_error: false }] } });
    }
    finish();
  }
  if (sc === 'agen-selesai' || sc === 'agen-gagal') { // satu subagent "fe" selesai atau gagal, lalu run selesai
    out({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'tk1', name: 'Task', input: { subagent_type: 'fe', prompt: 'kerjakan', description: 'fe' } }] } });
    out({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tk1', content: sc === 'agen-gagal' ? 'gagal' : 'beres', is_error: sc === 'agen-gagal' }] } });
    finish();
  }
  if (sc === 'subagent') { // putar ulang stream asli (docs/SPIKE.md T1) tanpa baris init
    const f = new URL('./fixtures/stream/subagent-background-haiku.jsonl', import.meta.url);
    for (const l of fs.readFileSync(f, 'utf8').split('\n').filter(Boolean)) if (JSON.parse(l).subtype !== 'init') process.stdout.write(l + '\n');
  }
  if (sc === 'crash') {
    process.stderr.write('boom: sesuatu rusak\n');
    process.exit(3);
  }
}

readline.createInterface({ input: process.stdin }).on('line', (line) => {
  const m = JSON.parse(line);
  if (m.type === 'control_response') {
    const w = waiting.get(m.response.request_id);
    if (w) { waiting.delete(w.id); w.r(m.response); }
  } else if (m.type === 'control_request') {
    out({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id, response: {} } });
    if (m.request.subtype === 'interrupt' && sc !== 'stop-hang') out({ type: 'result', subtype: 'error_during_execution', is_error: true });
  } else if (m.type === 'user') {
    const text = typeof m.message.content === 'string' ? m.message.content : '';
    if (!started) {
      started = true;
      const resumed = args.includes('--resume') ? args[args.indexOf('--resume') + 1] : null;
      sc = / --crew --milestone /.test(text) ? 'batch' : /\[([\w-]+)\]/.exec(text)?.[1] ?? (resumed ? 'lanjut' : 'ok');
      out({ type: 'system', subtype: 'init', session_id: resumed ?? (args.includes('--session-id') ? args[args.indexOf('--session-id') + 1] : 'sess-fake'), model: 'fake', permissionMode: 'default' });
      if (sc === 'lanjut') { say(`lanjut:${resumed}:${text}:${args.includes('--model') ? args[args.indexOf('--model') + 1] : '-'}`); finish(); return; }
      run(text);
    } else extras.push(text);
  }
}).on('close', () => {
  if (sc === 'stop-hang') return; // sengaja tidak mau berhenti
  process.exit(0);
});
setInterval(() => {}, 1 << 30); // jaga proses tetap hidup sampai stdin ditutup
