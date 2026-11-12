#!/usr/bin/env node
// Catat setiap pemanggilan tool Skill ke .claude/agent-log.txt proyek, sebagai bukti skill apa yang benar-benar dimuat dan oleh agent mana.
// Skill di frontmatter `skills:` agent dimuat saat agent mulai (tidak lewat tool Skill), jadi tidak tercatat di sini; agent-log mencatat agent-nya.
const fs = require('fs');
let raw = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  try {
    const ev = JSON.parse(raw);
    const inp = ev.tool_input || {};
    const skill = inp.skill || inp.name || inp.command || 'unknown';
    const who = ev.agent_type || ev.subagent_type || (ev.agent_id ? `agent:${ev.agent_id}` : 'utama');
    fs.mkdirSync('.claude', { recursive: true });
    fs.appendFileSync('.claude/agent-log.txt', `${new Date().toISOString()} skill ${skill} (${who})\n`);
  } catch (_) { /* jangan pernah menggagalkan sesi */ }
});
