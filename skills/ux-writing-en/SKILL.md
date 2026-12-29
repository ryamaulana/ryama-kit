---
name: ux-writing-en
description: Addendum to the ux-writing skill for English UIs - second person, word limits measured by the audit, no slogans or rhyme on functional screens, no claims beyond the PRD. Wins over ux-writing when they conflict. Use only when the UI language is English. Used by ui-designer, ui-critic and ux.
---

# UX writing, English (addendum, wins over `ux-writing`)

General principles (purposeful, concise, conversational, clear; patterns for buttons, errors, empty states, confirmations) live in the `ux-writing` skill. Read that first. This file only holds what is specific to this kit. For Indonesian UIs use `ux-writing-id` instead; never mix both on one screen.

## Extra rules

1. **Plain English, second person ("you").** No exclamation hype; at most 1 exclamation mark per screen. Sentence case everywhere (capital only at the start of a sentence and for proper nouns). Prefer everyday words over jargon.
2. **Task first, brand second.** A functional screen title names the task ("Sign in"), not a slogan. No rhyme or wordplay on functional screens (sign in, sign up, pay, active exam). Marketing pages: section P1-P7.
3. **Do not repeat.** A sentence that loses no information when deleted is deleted.
4. **Facts only from the PRD.** Numbers, features, "automatic", "free" must trace to the PRD. Not in the PRD: write it neutrally and record a question for the user. Never invent.
5. **One term, one meaning.** Write the glossary (max 10 lines) under "Terms & tone" in `docs/DESIGN.md` before writing any text.
6. **Placeholder = an example value** ("name@email.com"), not a rule. Rules ("at least 8 characters") become permanent helper text, only on screens that create data (sign up, change password). The sign-in screen has none.
7. **Word limits (measured by the audit):**

| Element | Limit |
|---|---|
| Screen title | 1-6 words, max 8 |
| Subtitle | 1 sentence, 16 words or fewer; omit if the title is enough |
| Explanation on a marketing page | 1-2 sentences, length follows content (P4) |
| Body sentence | 20 words or fewer; paragraph 2 sentences or fewer |
| Button | 1-3 words, verb + object |
| Link | does not break across lines (`white-space: nowrap`) |

Not used from `ux-writing`: 40-60 character lines (use 50-75), comprehension percentages per word count (source not found), and validation while typing (`design-principles` section C).
Put the distinguishing word in the first two words of titles, links and list rows.

## Text on work screens and dashboards (T1-T6)

The PRD and UX.md fix the MEANING and the numbers, not the words on screen.

- T1 Internal names (features, system states, data terms) never show. A word passes only if users say it daily: "3 fulfillments pending" → "3 orders not shipped".
- T2 A number is label + value, plus one note only if the number would be misread without it. Never both a percentage and its fraction.
- T3 A problem row is one sentence someone could say aloud, not comma-separated fragments. The button already names the action.
- T4 What is normal, needs no action, or explains how the system works stays off the first page.
- T5 A section title names the thing; sort order, range and threshold are not part of it.
- T6 Text that repeats a nearby title, label, colour or button is deleted.

**Text list (required before exporting a screen, also when only the text changes):** copy ALL screen text except sample data to `docs/bukti/<slug>/teks.md`: `text | what goes wrong without it? | keep / change to / delete`. No real consequence = delete. On marketing pages the middle column is `which buyer question does it answer?`; not in the UX.md question table = delete or move to help. Never delete warnings about money, data loss, safety or privacy.

## Text on marketing pages (P1-P7)

The content comes from `copywriting` (buyer questions and facts). This is how to word it: **inform, do not persuade.** Copy reads as machine-made when every line tries to convince. Notes in UX.md are material, not finished sentences.

- P1 The main title says what it is and for whom, even if plain: "Queue app for clinics and private practices".
- P2 A section title names the thing or activity, no full stop: "Warehouse stock", not "Stock, always under control." It must sound natural aloud; a two-line slot in the design is no reason to fill two lines or join two topics.
- P3 An explanation says what happens: who does what, and what comes out. Take the detail from users' daily work. System rules and device specs are not detail; they go to help unless they decide whether the product can be used: "Sales are totalled per shift, so morning and evening tills stay separate".
- P4 Length follows content. Sections side by side must not share the same pattern, sentence count and opening word. Never pad to even them out.
- P5 Not used: pairs of short mirrored sentences, "without X", "no more X", "just X", "simply X", self-answered questions.
- P6 Sample content reads as its sender would really type it: an institution greets and writes in full, a person is short and untidy ("ok thanks, will pick up around 5").
- P7 A limit that affects the reader is stated in place, briefly ("From the Pro plan"). Long terms go to pricing.

The tone may be livelier if the user voice in KAMUS.md is; P5 still applies. Test: does each sentence inform or persuade? Replace the persuading ones with the event that proves them. Then read the page top to bottom: two sections with the same rhythm = rewrite one.

## Calibration (sign-in screen, bad original copy)

| Original | Problem | Fix |
|---|---|---|
| "Fill the bubble, beat the clock." | rhyme, metaphor, does not say the product | "Practice tests with a timer per section" (if in the PRD) |
| "Welcome back!" | greeting carries no information | "Sign in" |
| "Sign in to your account" | "to your account" adds nothing | "Sign in" |
| "Continue your running test or see your latest score." | an ad on a task page, two goals | delete, or "Resume your test or see your score." |
| Password placeholder "At least 8 characters" | a rule on the sign-in screen | leave empty; move the rule to Sign up |
| "Terms of service and Privacy policy" split across lines | broken link | `nowrap` or shorten |

## Check before handing over

Delete test (each sentence), brand-cover test (the product and next step are clear from the text alone), count test (table above), trace test (each claim to the PRD), repeat test (is the same info shown twice?).

Critic: copy score 1-5, each violation written as **quote of the original -> problem -> replacement**. The `ui-craft` audit measures title/sentence/button length, placeholders holding rules, repeated sentences, broken links, filler words and exclamation marks (run it with `--lang en` or an `<html lang="en">` page). Clarity of meaning is judged by the critic.
