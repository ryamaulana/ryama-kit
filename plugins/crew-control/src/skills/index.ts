// skills/: penghuni tetap (skill di `skills:` agent yang terbukti termuat) dan tamu (alat Skill) per gedung.
import fs from 'node:fs';
import { parseAgentMd } from '../teams/agent-md.js';
import { findSkillFile, isLoaded, skillName, type SkillDirs } from './loader.js';
import { Ledger, type Guest, type Resident } from './ledger.js';

/** callId = id pemanggilan agent (null = orkestrator, tamu ke lobi). */
export type SkillEvent =
  | { type: 'skill-call'; buildingId: string; skill: string; callId: string | null; useId: string; at: string }
  | { type: 'skill-done'; buildingId: string; useId: string }
  | { type: 'agent-stop'; buildingId: string; callId: string; agentFile: string; transcriptPath: string; at: string };

export interface Skills {
  observe(event: SkillEvent): void;
  residentsOf(buildingId: string): Resident[];
  /** callId null = tamu di lobi. */
  guestsNow(buildingId: string): (Guest & { callId: string | null })[];
}

export function createSkills(dirs: SkillDirs): Skills {
  const ledger = new Ledger();
  const read = (f: string) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
  return {
    observe(e) {
      if (e.type === 'skill-call') {
        const skill = skillName(e.skill);
        if (skill) ledger.visit(e.buildingId, { skill, callId: e.callId, useId: e.useId, since: e.at });
      } else if (e.type === 'skill-done') {
        ledger.leave(e.buildingId, (v) => v.useId === e.useId);
      } else {
        ledger.leave(e.buildingId, (v) => v.callId === e.callId);
        if (!ledger.firstStop(e.buildingId, e.callId)) return;
        const md = read(e.agentFile), tr = read(e.transcriptPath);
        if (md === null || tr === null) return; // tanpa bukti, tidak ada penghuni
        let skills: string[];
        try { skills = parseAgentMd(md).skills; } catch { return; }
        for (const s of new Set(skills.map(skillName))) {
          const f = s && findSkillFile(s, dirs);
          if (s && f && isLoaded(f, tr)) ledger.load(e.buildingId, s, e.at);
        }
      }
    },
    residentsOf: (b) => ledger.residents(b),
    guestsNow: (b) => ledger.guests(b),
  };
}
