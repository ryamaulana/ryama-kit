import { z } from 'zod';

// Hook HTTP dari Claude Code (aplikasi desktop) ke POST /hook/desktop (ARCHITECTURE 7.G). Payload dari luar: dibatasi panjangnya,
// bidang tak dikenal dibiarkan lewat (Claude Code menambah bidang antar versi) tetapi tidak dipakai.
export const DESKTOP_HOOK_EVENTS = [
  'SessionStart', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PermissionRequest', 'SubagentStart', 'SubagentStop', 'Stop', 'SessionEnd',
] as const;

const Str = (max: number) => z.string().max(max).nullish();
export const DesktopHookBody = z.looseObject({
  session_id: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9-]{0,99}$/),
  hook_event_name: z.string().min(1).max(50), // nama di luar DESKTOP_HOOK_EVENTS dijawab {} tanpa dicatat
  cwd: Str(1000), transcript_path: Str(1000), model: Str(200), source: Str(50), reason: Str(200),
  prompt: Str(200_000), last_assistant_message: Str(200_000),
  tool_name: Str(200), tool_use_id: Str(200), tool_input: z.unknown().optional(), tool_response: z.unknown().optional(),
  agent_id: Str(200), agent_type: Str(200),
});
export type DesktopHookBody = z.infer<typeof DesktopHookBody>;

// Jawaban ke Claude Code: {} = tidak ada keputusan; continue:false = hentikan (Stop dari dashboard); decision = jawaban izin/pertanyaan.
export const DesktopHookResponse = z.union([
  z.object({}).strict(),
  z.object({ continue: z.literal(false), stopReason: z.string() }).strict(),
  z.object({
    hookSpecificOutput: z.object({
      hookEventName: z.literal('PermissionRequest'),
      decision: z.discriminatedUnion('behavior', [
        z.object({ behavior: z.literal('allow'), updatedInput: z.record(z.string(), z.unknown()).optional() }).strict(),
        z.object({ behavior: z.literal('deny'), message: z.string(), interrupt: z.boolean().optional() }).strict(),
      ]),
    }).strict(),
  }).strict(),
]);
export type DesktopHookResponse = z.infer<typeof DesktopHookResponse>;
