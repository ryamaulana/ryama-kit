// Seam: Store.replayAndSubscribe (antarmuka publik, SQLite memori). Menangkap: event terpotong di batas halaman, urutan, event baru setelah replay.
// Terlewat: transport SSE di server.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/store/index.js';
import type { ToolEvent } from '../src/contract/index.js';

const tool = (i: number) => ({ toolUseId: `t${i}` }) as unknown as ToolEvent;

function fill(n: number): Store {
  const s = new Store(':memory:');
  for (let i = 0; i < n; i++) s.addTool('r1', tool(i));
  return s;
}

test('replay 5001 event: tidak ada yang hilang, berurutan, tanpa duplikat', () => {
  const s = fill(5001);
  const got: number[] = [];
  const off = s.replayAndSubscribe('r1', 0, (e) => got.push(e.seq));
  assert.equal(got.length, 5001);
  assert.deepEqual(got, [...got].sort((a, b) => a - b));
  assert.equal(new Set(got).size, 5001);
  s.addTool('r1', tool(9999)); // event baru setelah replay tetap sampai
  assert.equal(got.length, 5002);
  off();
});

test('replay dengan after di tengah halaman: hanya event setelahnya, 10001 event', () => {
  const s = fill(10001);
  const got: number[] = [];
  s.replayAndSubscribe('r1', 4999, (e) => got.push(e.seq))();
  assert.equal(got.length, 10001 - 4999);
  assert.equal(got[0], 5000);
  assert.equal(got.at(-1), 10001);
});

test('replay tepat 5000 event dan run kosong', () => {
  const got: number[] = [];
  fill(5000).replayAndSubscribe('r1', 0, (e) => got.push(e.seq))();
  assert.equal(got.length, 5000);
  const none: number[] = [];
  new Store(':memory:').replayAndSubscribe('x', 0, (e) => none.push(e.seq))();
  assert.equal(none.length, 0);
});
