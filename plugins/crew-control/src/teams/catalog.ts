// TeamCatalog: tiap subfolder dari CREW_TEAM_DIRS = satu plugin tim. Dipindai tiap panggilan, jadi agent baru langsung muncul.
// [Fase 1] A14: tanpa crew/team.json, plugin bernama "fullstack-dev" memakai fullstack.fallback.json (data, bukan kode); plugin lain tanpa team.json dilewati.
import fs from 'node:fs';
import path from 'node:path';
import { Team, TeamManifest, type TeamCommand, type TeamSummary } from '../contract/index.js';
import { AgentMdError, parseAgentMd, type AgentDef } from './agent-md.js';

const FALLBACK = path.join(import.meta.dirname, 'fullstack.fallback.json');
const FALLBACK_PLUGIN = 'fullstack-dev';

export interface TeamCatalog {
  list(): TeamSummary[]; get(id: string): Team | null; agentOf(team: Team, name: string): Team['agents'][number] | undefined; command(team: Team, id: string): TeamCommand | undefined;
  /** Template perintah `kind: backlog` milik tim (undefined bila tim tidak ada atau tidak punya). */
  backlogTemplate(teamId: string | null): string | undefined;
}

/**
 * Perintah sesi alur backlog dari satu template perintah backlog tim: batch = template itu ({note} dikosongkan),
 * Ubah = perintah agent `backlog` di plugin yang sama (awalan "/plugin:" diambil dari template).
 * shortcut: nama agent `backlog` diasumsikan ada di tiap tim; pindah ke field team.json bila ada tim yang menamainya lain.
 */
export function backlogPrompts(template: string): { batch: string; edit: string } {
  const prefix = /^\/([^:\s/]+):/.exec(template)?.[1];
  return {
    batch: template.replaceAll('{note}', ''),
    edit: `${prefix ? `/${prefix}:backlog ` : ''}Ubah usulan milestone {milestone}: {note}`,
  };
}

// Template perintah hanya dipakai server (tidak ada di kontrak API Team): disimpan di samping objek Team.
const fullCommands = new WeakMap<Team, TeamCommand[]>();

const bad = (id: string, name: string, file: string, section: string, message: string): Team => ({
  id, name, valid: false, error: { file, section, message }, commands: [], agents: [],
  orchestrator: { id: '', label: '' }, flow: { nodes: [], edges: [] }, milestoneKinds: [],
});

const PARTS = ['.claude-plugin', 'agents', 'commands', 'crew', 'skills'];
const VERSION = /^(\d+(\.\d+)+([-+].*)?|[0-9a-f]{7,40})$/;
const subDirs = (d: string) => fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
const isPlugin = (d: string) => PARTS.some((x) => fs.existsSync(path.join(d, x)));

/**
 * Plugin di bawah satu folder tim: `<akar>/<plugin>/` (repo) atau `<akar>/<plugin>/<versi>/` (cache plugin terpasang).
 * shortcut: versi dipilih dari nomor tertinggi di folder; baca installed_plugins.json bila turun versi harus dihormati.
 */
export function pluginDirs(root: string): { name: string; dir: string }[] {
  if (!fs.existsSync(root)) return [];
  return subDirs(root).flatMap((name) => {
    const dir = path.join(root, name);
    if (isPlugin(dir)) return [{ name, dir }];
    const latest = subDirs(dir).filter((v) => VERSION.test(v) && isPlugin(path.join(dir, v)))
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1);
    return latest ? [{ name, dir: path.join(dir, latest) }] : [];
  });
}

/** Folder tim bawaan dari akar plugin ini: induknya (repo), atau folder marketplace bila terpasang di cache/<marketplace>/crew-control/<versi>. */
export function defaultTeamDir(self: string): string {
  const parent = path.dirname(self);
  return path.basename(parent) === 'crew-control' ? path.dirname(parent) : parent;
}

/** agentDirs relatif ke plugin; "../<plugin-saudara>/..." di cache terpasang menunjuk versi terpasang plugin saudara itu. */
function agentDir(name: string, pluginDir: string, d: string): string {
  const direct = path.resolve(pluginDir, d);
  const sib = /^\.\.\/([^/]+)\/(.+)$/.exec(d);
  if (fs.existsSync(direct) || !sib || path.basename(path.dirname(pluginDir)) !== name) return direct;
  const other = pluginDirs(path.resolve(pluginDir, '..', '..')).find((p) => p.name === sib[1]);
  return other ? path.resolve(other.dir, sib[2]!) : direct;
}

function load(dirName: string, pluginDir: string): Team | null {
  const manifestFile = path.join(pluginDir, 'crew', 'team.json');
  let file = manifestFile;
  if (!fs.existsSync(manifestFile)) {
    if (dirName !== FALLBACK_PLUGIN || !fs.existsSync(path.join(pluginDir, 'agents'))) return null;
    file = FALLBACK;
  }
  let raw: unknown;
  try { raw = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return bad(dirName, dirName, file, 'json', 'Bukan JSON yang valid.'); }
  const parsed = TeamManifest.safeParse(raw);
  if (!parsed.success) {
    const i = parsed.error.issues[0]!;
    const r = raw as { id?: unknown; name?: unknown };
    return bad(typeof r?.id === 'string' ? r.id : dirName, typeof r?.name === 'string' ? r.name : dirName, file, i.path.join('.') || 'team', i.message);
  }
  const m = parsed.data;
  const agents = new Map<string, AgentDef>();
  for (const d of m.agentDirs) {
    const dir = agentDir(dirName, pluginDir, d);
    if (!fs.existsSync(dir)) return bad(m.id, m.name, file, 'agentDirs', `Folder agent tidak ada: ${d}`);
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md')).sort()) {
      const p = path.join(dir, f);
      try { const a = parseAgentMd(fs.readFileSync(p, 'utf8')); agents.set(a.id, a); } catch (e) {
        if (e instanceof AgentMdError) return bad(m.id, m.name, p, e.section, e.message);
        throw e;
      }
    }
  }
  const missing = m.flow.nodes.find((n) => !agents.has(n));
  if (missing) return bad(m.id, m.name, file, 'flow.nodes', `Agent "${missing}" ada di alur tetapi tidak ada di folder agent.`);
  const team: Team = {
    id: m.id, name: m.name, valid: true,
    commands: m.commands.map(({ id, label, kind, needsText, placeholder }) => ({ id, label, kind, needsText, placeholder })),
    agents: [...agents.values()], orchestrator: m.orchestrator, flow: m.flow, milestoneKinds: m.milestoneKinds,
  };
  fullCommands.set(team, m.commands);
  return team;
}

export function createCatalog(dirs: string[]): TeamCatalog {
  const all = (): Team[] => {
    const seen = new Set<string>();
    const out: Team[] = [];
    for (const p of dirs.flatMap(pluginDirs)) {
      const t = load(p.name, p.dir);
      if (t && !seen.has(t.id)) { seen.add(t.id); out.push(t); }
    }
    return out;
  };
  return {
    list: () => all().map(({ id, name, valid, error, commands }) => ({ id, name, valid, ...(error ? { error } : {}), commands })),
    get: (id) => all().find((t) => t.id === id) ?? null,
    agentOf: (team, name) => team.agents.find((a) => a.id === name),
    command: (team, id) => fullCommands.get(team)?.find((c) => c.id === id),
    backlogTemplate: (teamId) => {
      // run lama tanpa tim: tim sah pertama yang punya perintah backlog (sama dengan tim bawaan proyek di server)
      const find = (t: Team) => fullCommands.get(t)?.find((c) => c.kind === 'backlog')?.template;
      if (teamId) { const t = all().find((x) => x.id === teamId && x.valid); return t && find(t); }
      return all().filter((x) => x.valid).map(find).find((x) => x);
    },
  };
}
