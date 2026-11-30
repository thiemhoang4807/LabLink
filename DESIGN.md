---
version: 5.0
name: LabLink-Swiss-Editorial
description: >-
  LabLink Swiss Editorial design system ("Carbon × Bone × Signal Vermilion") for
  UIT research lab matching (SEApp 2026). 2 neutral tones — Matte Carbon Black
  (#111111) and Warm Architectural Bone (#F4F3EF / #FFFFFF / #EAE8E1) — paired
  with 1 contrasting pop accent: International Signal Vermilion (#FF4D00). Unified
  self-hosted Be Vietnam Pro typography with tabular numerals, zero violet, and
  zero AI-slop filler.
---

# LabLink Design System — Swiss Editorial (`DESIGN.md`)

## 1. Visual Theme & Atmosphere

High-contrast architectural graphic design inspired by Swiss grids, Teenage Engineering, and Kinfolk:

- **2 Neutrals + 1 Contrasting Pop Accent (60–30–10)**:
  - **60% Warm Bone Paper (`#F4F3EF` / `#FFFFFF` / `#EAE8E1`)**: Sunlit tactile paper ground, crisp white sheets, warm stone footers/tracks, exposed `#DEDBD2` architectural hairlines.
  - **30% Matte Carbon Black (`#111111`)**: Full-bleed dark exhibition stage on Login, structural dark collapsible left sidebar, featured Dashboard Carbon Bento cell, Carbon header band on Profile Completion & Identity cards, Carbon user chat bubbles, and primary dark `Ứng tuyển ngay` / active topic pills.
  - **10% International Signal Vermilion (`#FF4D00`)**: Electric orange-red pop reserved strictly for high-signal focal points — primary Submit/CTA buttons (`Đăng nhập`, `Lưu thay đổi hồ sơ`, `Tạo phòng lab mới`, `Hoàn thiện hồ sơ`), active sidebar `3px` left rail, inline match progress bar, featured KPI numeral (`24`), notification unread dot, and optical laser refraction artwork.
- **Strictly Self-Hosted & Offline Safe**: Uses bundled `@fontsource/be-vietnam-pro` (400/500/600/700) for the application workspace, scoped `@fontsource/newsreader` (400/500 italic) + `@fontsource/ibm-plex-mono` (400/500) on the Login intro showcase, and local `apps/web/public/login-lab-photo.png` (`1376×768`) — zero external font CDNs or remote assets.

## 2. Color Palette & Semantic Roles

| Token | Hex / Value | Role |
|---|---|---|
| `--bg` | `#F4F3EF` | Warm Bone page canvas |
| `--surface` | `#FFFFFF` | Cards, forms, modals, tables |
| `--surface-subtle` | `#EAE8E1` | Warm Stone tonal card footers, Kanban tracks, secondary chips |
| `--surface-hover` | `#DFDCD3` | Warm Stone hover surface |
| `--carbon` | `#111111` | Dark exhibition stage, collapsible sidebar, featured Bento KPI, Carbon headers |
| `--carbon-elevated` | `#1C1C1F` | Active nav pill inside dark Carbon sidebar |
| `--on-carbon` | `#F4F3EF` | High-contrast warm white text on Carbon |
| `--primary` | `#FF4D00` | Signal Vermilion primary CTA, active rail, match bars (`--primary-hover: #E04400`) |
| `--ink` | `#111111` | Primary headings & high-contrast ink |
| `--ink-secondary` | `#383733` | Body copy & descriptions |
| `--muted` | `#68665F` | Labels & quiet metadata |
| `--subtle` | `#96938A` | Placeholders & dividers |
| `--accent-soft` | `#FFF1EB` | Subtle Vermilion wash for match pills & interest chips |
| `--accent-border` | `#FFC4AB` | Hairline border for Vermilion-tinted pills |
| `--accent-ink` | `#CC3D00` | WCAG AA Vermilion text on light surfaces |
| `--accent-ring` | `rgba(255, 77, 0, 0.22)` | Focus glow |
| `--border` | `#DEDBD2` | Exposed Swiss `1px` architectural hairline |
| `--border-strong` | `#C4C0B4` | Inputs & interactive borders |
| `--border-soft` | `#ECEAE3` | Subtle internal divider |

- **Strictly Forbidden**: Never use violet, lavender, leftover teal, or royal blue accents.

### Pipeline Status Semantics (WCAG AA Contrast)

| Status | Ink | Surface | Border |
|---|---|---|---|
| `submitted` | `#383733` | `#EAE8E1` | `#DEDBD2` |
| `reviewing` | `#9A5500` | `#FDF5E6` | `#F2D59B` |
| `interview` | `#CC3D00` | `#FFF1EB` | `#FFC4AB` |
| `accepted` | `#0B6B4B` | `#EAF7F1` | `#A6DEC5` |
| `rejected` | `#B91C1C` | `#FEF2F2` | `#FECACA` |
| `withdrawn` | `#68665F` | `#EAE8E1` | `#C4C0B4` |

## 3. Typography Rules (`Be Vietnam Pro` + Editorial Intro Pairing)

- **Workspace Font**: `"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` (weights 400, 500, 600, 700 — designed natively for Vietnamese diacritics across the entire logged-in workbench).
- **Login Intro Showcase Pairing**: Combines `Be Vietnam Pro` 700 display sans with `"Newsreader"` (italic 400/500 serif accent) and `"IBM Plex Mono"` (technical index & metadata `01 / DANH BẠ`, `UIT · ĐHQG-HCM / 2026`).
- **Scale**:
  - `h1`: `30px`, weight `700`, letter-spacing `-0.03em`, line-height `1.15`, `text-wrap: balance`
  - `h2`: `17px`, weight `700`, letter-spacing `-0.02em`, line-height `1.28`
  - `h3`: `15px`, weight `600`, letter-spacing `-0.015em`, line-height `1.35`
  - Body: `14px`, line-height `1.55`, color `--ink-secondary`
  - Dashboard KPI Numerals: `36px`–`38px`, weight `700`, `font-variant-numeric: tabular-nums` (no sub-captions under numbers).

## 4. Component Stylings (Extracted from Swiss Comps)

- **Dedicated Editorial Landing (`/`)**: Matte Carbon (`#111111`) architectural hero combining 3 fonts (`Be Vietnam Pro` + `Newsreader Italic` in `#FF4D00` + `IBM Plex Mono` metadata/indices) with interactive slide showcase (`login-lab-photo.png`, `landing-lab-2..4.png`, pause-on-hover/focus and clickable bar navigation) above a Warm Bone (`#F4F3EF`) 2-column UIT workflow ledger (transparent `50/35/15` matching formula + 4-stage pipeline on the left, Student & Lecturer role entry cards on the right).
- **Standalone Login (`/login`)**: Clean centered Warm Bone (`#F4F3EF`) authentication page with a top `← Trang giới thiệu` back link to `/`, pure-white `.login-card` (`Chào bạn trở lại.`), Signal Vermilion primary CTA, and Carbon-outlined demo role buttons.
- **Dark Carbon Collapsible Sidebar & Bone Topbar**: `240px` `#111111` sidebar with white `<Brand />` + `#FF4D00` emblem and `#FF4D00` `3px` active indicator bar. Collapses smoothly on desktop via topbar 3-bar `<Menu />` button / `Ctrl+B` (`localStorage` persisted), surfacing compact dark `<Brand />` on the translucent Bone topbar alongside `/` quick-search focus shortcut (`Escape` clears/blurs).
- **Exposed Hairline KPI Bento Grid & Role Side Widget**: 4-column unified `1px` grid (`gap: 1px; background-color: var(--border)`) with cell 1 in solid Carbon `#111111` displaying `#FF4D00` numerals + operational context and cells 2–4 on `#FFFFFF` with `#111111` numerals; paired with a role-specific right-hand widget (Student `Hoàn thiện hồ sơ` checklist vs Lecturer `Tiến độ tuyển chọn` proportional `scaleX` stage bars).
- **Interactive Applications Pipeline & Swiss LabCard**: Clickable 6-stage `.app-pipeline-bar` stage filters (`aria-pressed`) with `?app=<id>` modal deep-links; `#FFFFFF` `LabCard` with `10px` radius, `scaleX` match progress bar inside `.match-pill`, flush `#EAE8E1` footer strip with `#FFFFFF` metadata chips, and role/state-aware actions (`Chi tiết`, `Quản lý`, `<Status />`, or solid Carbon `#111111` `Ứng tuyển ngay`).

## 5. Layout, Elevation, Motion & Accessibility

- Sharp radii (`4px` / `6px` / `10px` / `14px`), `1px` structural contrast over blurred shadows at rest, `-2px` card hover lift with Carbon border highlight (`--shadow-card-hover`), explicit `transform`/`opacity` CSS transitions (`120–240ms`, `cubic-bezier(0.2, 0.8, 0.2, 1)`, zero `transition: all`), `.page > :not(.modal-backdrop)` and `.modal` entrance animations (modals always above `.topbar`), full `:focus-visible` / `:focus-within`, `prefers-reduced-motion` (`animation-delay: 0ms`, `transition-delay: 0ms`), and zero horizontal overflow across `1440×900` and `390×844`.
