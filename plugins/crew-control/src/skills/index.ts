// skills/: penghuni tetap (skill di `skills:` agent yang terbukti termuat) dan tamu (alat Skill) per gedung.
import fs from 'node:fs';
import { isInside } from '../projects.js';
import type { Store } from '../store/index.js';
import { parseAgentMd } from '../teams/agent-md.js';
import { findSkillFile, isLoaded, skillName, type SkillDirs } from './loader.js';
import { Ledger, type Guest, type Resident } from './ledger.js';

/** Lantai lobi (id orkestrator di team.json). */
const LOBBY = 'orkestrator';

/**
 * callId = id pemanggilan agent (null = orkestrator, tamu ke lobi); agent = lantai pemanggil.
 * Tamu pergi saat pemanggilan agent berakhir (agent-stop) atau giliran/proses sesinya berakhir (session-end), PRD F3.
 */
export type SkillEvent =
  | { type: 'skill-call'; buildingId: string; skill: string; callId: string | null; useId: string; at: string; agent?: string | null; activityId?: string | null; session?: string | null }
  | { type: 'session-end'; buildingId: string; session: string; at: string }
  | { type: 'agent-stop'; buildingId: string; callId: string; agentFile: string; transcriptPath: string; at: string; agent?: string | null };

export interface Skills {
  observe(event: SkillEvent): void;
  residentsOf(buildingId: string): Resident[];
  /** callId null = tamu di lobi. */
  guestsNow(buildingId: string): (Guest & { callId: string | null })[];
}

/** transcriptRoot diisi = transkrip di luar folder itu tidak dibaca (path datang dari isi hook). */
export function createSkills(dirs: SkillDirs & { transcriptRoot?: string }, store: Store): Skills {
  const ledger = new Ledger(store);
  const read = (f: string) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
  const apply = (e: SkillEvent) => {
    if (e.type === 'skill-call') {
      const skill = skillName(e.skill);
      if (skill) ledger.visit(e.buildingId, { skill, agent: (e.callId && e.agent) || LOBBY, activityId: e.activityId ?? null, callId: e.callId, session: e.session ?? null, useId: e.useId, since: e.at });
    } else if (e.type === 'session-end') {
      ledger.leave(e.buildingId, (v) => v.session === e.session, e.at);
    } else {
      ledger.leave(e.buildingId, (v) => v.callId === e.callId, e.at);
      if (!ledger.firstStop(e.buildingId, e.callId)) return;
      if (dirs.transcriptRoot && !isInside(dirs.transcriptRoot, e.transcriptPath)) return;
      const md = read(e.agentFile), tr = read(e.transcriptPath);
      if (md === null || tr === null) return; // tanpa bukti, tidak ada penghuni
      let def: ReturnType<typeof parseAgentMd>;
      try { def = parseAgentMd(md); } catch { return; }
      for (const s of new Set(def.skills.map(skillName))) {
        const f = s && findSkillFile(s, dirs);
        if (s && f && isLoaded(f, tr)) ledger.load(e.buildingId, e.agent || def.id, s, e.at);
      }
    }
  };
  return {
    // Pencatatan skill tidak boleh menggagalkan hook (izin, Jeda).
    observe(e) { try { apply(e); } catch (x) { console.error(x); } },
    residentsOf: (b) => ledger.residents(b),
    guestsNow: (b) => ledger.guests(b),
  };
}
