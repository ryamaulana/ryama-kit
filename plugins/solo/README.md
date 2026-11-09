# solo

Satu agent = satu ahli di bidangnya, dipanggil manual dengan input apa pun. Agent membaca folder sendiri (proyek apa, medium apa, tahap mana), menentukan sendiri jenis pekerjaannya (jawab, buat dari nol, lanjutkan, poles, rombak, audit), lalu:
- langsung kerja bila permintaannya jelas dan masuk akal;
- memberi penilaian jujur dulu bila permintaan tidak cocok dengan kondisi ("ini bukan masalah poles, fondasinya yang salah"), dengan bukti dan 2-3 opsi;
- bertanya "mau diapain" dengan pilihan dan rekomendasi bila inputnya terlalu samar.

Tidak terbatas pada web. Skill tiap peran ikut termuat lewat `skills:`, dan yang besar dimuat sendiri saat dibutuhkan, jadi kamu cukup memanggil satu agent. Tanpa orkestrator, backlog, atau tahap; dokumen alur dipakai bila ada, tidak diwajibkan. Cara kerja bersama ada di skill `solo-mode`.

| Agent | Ahli | Skill termuat | Dimuat sendiri bila perlu | Model |
|---|---|---|---|---|
| solo-prd | product manager | prd, prd-review | product-marketing | opus |
| solo-ux | desainer UX | ux-designer | dashboard-design, product-marketing, cro, copywriting, ux-writing-id/en | opus |
| solo-architect | arsitek software | codebase-design, domain-modeling, security-checklists | - | opus |
| solo-ui | desainer UI + engineer tampilan (web, mobile, desktop, grafis) | design-principles, ui-craft, ux-writing | ux-writing-id/en, antislop, antislop-ui, antislop-layoutmobile, design-taste-frontend, web-design-guidelines, dashboard-design, copywriting, cro | opus |
| solo-ui-critic | kritikus desain independen (read-only) | design-principles, ux-writing | ux-writing-id/en, dashboard-design, cro | opus |
| solo-fe | engineer frontend/klien | ponytail | tdd, diagnosing-bugs | sonnet |
| solo-be | engineer backend/data | security-checklists, ponytail, codebase-design, tdd | diagnosing-bugs | sonnet |
| solo-qa | engineer QA | playwright-review | - | sonnet |
| solo-cyber | engineer keamanan (read-only) | security-checklists | ponytail-review, ponytail-audit | sonnet |

`backlog` tidak dibuat versi solo karena tugasnya memang mengatur alur.

## Pakai
Ketik `@` lalu pilih agent, atau tulis biasa. Input bebas:

```
pakai agent solo-ui: lihat web ini, menurutmu gimana?
pakai agent solo-ui: rapikan UI dan UX writing, arah sudah oke
pakai agent solo-ux: rancang UX dari nol untuk ide ini, UI-nya biarin dulu
pakai agent solo-ui-critic: nilai slide di docs/pitch.html
pakai agent solo-cyber: aman nggak buat dirilis?
```

Bila agent berhenti dengan **Penilaian awal** dan **Perlu keputusanmu**, jawab pilihannya; agent melanjutkan dari situ, bukan mulai ulang. Bilang "putuskan sendiri" kalau mau agent langsung memakai rekomendasinya (kecuali keputusan yang tidak bisa dibalik, itu selalu ditanyakan).

## Ketergantungan
- `fullstack-dev` terpasang: `security-checklists` dan `playwright-review` ada di plugin itu.
- Skill kit di `~/.claude/skills/` (install-global) dan `ui-craft` dengan Playwright untuk audit/screenshot web.
