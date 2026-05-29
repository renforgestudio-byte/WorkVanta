# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/workvanta/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** WorkVanta V8 SaaS
**Updated:** 2026-05-30
**Category:** Enterprise Multi-Tenant SaaS Dashboard

---

## Layout Architecture

WorkVanta uses a **split-canvas** layout:
- **Left sidebar** — dark navy, fixed 288px, `bg-sidebar` (`#06162D`)
- **Main canvas** — light white/slate background, scrollable
- **Topbar** — sticky, white/90 with backdrop blur, `h-16`

```
┌─────────────────────────────────────────┐
│  Sidebar (288px dark)  │  Topbar        │
│  navy #06162D          │  white h-16    │
│                        ├────────────────│
│  - WorkVanta logo      │  Page content  │
│  - WorkspaceSwitcher   │  (light canvas)│
│  - Nav sections        │                │
│  - QuickCreate btn     │                │
│  - User profile        │                │
└────────────────────────┴────────────────┘
```

---

## Global Rules

### Color Palette

| Role | Hex | CSS Variable / Tailwind |
|------|-----|------------------------|
| Sidebar bg | `#06162D` | `bg-sidebar` |
| Sidebar text | `#94A3B8` | `text-sidebar-text` |
| Sidebar muted | `#64748B` | `text-sidebar-muted` |
| Brand Blue | `#2563EB` | `rgb(var(--brand-blue))` / `text-brand-blue` |
| Brand Violet | `#5B2BFF` | `rgb(var(--brand-violet))` / `text-brand-violet` |
| Brand Cyan | `#16C7D9` | `rgb(var(--brand-cyan))` |
| Canvas bg | `#F8FAFC` | `bg-slate-50` |
| Card bg | `#FFFFFF` | `bg-white` |
| Deep text | `#0F172A` | `text-brand-deep` |
| Muted text | `#64748B` | `text-brand-muted` |
| Ink text | `#1E293B` | `text-brand-ink` |
| Border | `#E2E8F0` | `border-brand-border` |
| Gradient CTA | `from-brand-blue to-brand-violet` | `bg-gradient-to-r` |

**Notes:** Dark navy sidebar + light canvas is the WorkVanta signature. Never use full dark mode for the canvas.

### Typography

- **Heading Font:** Inter (system) — `font-semibold tracking-tight`
- **Body Font:** Inter (system) — `text-sm text-brand-ink`
- **Monospace:** Fira Code — only for code/IDs
- **Label style:** `text-xs font-semibold uppercase tracking-wide text-brand-muted`

### Spacing Tokens

| Token | Value | Usage |
|-------|-------|-------|
| `xs` | `4px` | Icon gaps |
| `sm` | `8px` | Tight gaps |
| `md` | `16px` | Standard padding |
| `lg` | `24px` | Section padding |
| `xl` | `32px` | Large gaps |
| `2xl` | `48px` | Section margins |

### Shadow Depths

| Token | Value | Usage |
|-------|-------|-------|
| `shadow-card` | `0 1px 3px rgba(15,23,42,0.06)` | Cards |
| `shadow-elevated` | `0 4px 12px rgba(15,23,42,0.10)` | Modals, hovers |
| `shadow-sm` | Tailwind default | Buttons |

---

## Component Specs

### Utility Classes (from globals.css)

```css
/* Always use these — never recreate inline */
.card { @apply rounded-xl border border-brand-border bg-white shadow-card; }
.kpi-card { @apply card flex flex-col gap-3 p-5; }
.pill { @apply inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium; }
.btn { @apply inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition; }
.btn-primary { @apply btn bg-gradient-to-r from-brand-blue to-brand-violet text-white shadow-sm; }
.btn-secondary { @apply btn border border-brand-border bg-white text-brand-ink shadow-sm; }
.btn-ghost { @apply btn text-brand-ink hover:bg-slate-100; }
.surface-panel { @apply rounded-lg border border-slate-200/80 bg-white shadow-card; }
.input { @apply w-full rounded-lg border border-brand-border bg-white px-3 py-2 text-sm; }
```

### Cards

```
rounded-xl border border-brand-border bg-white p-4 shadow-card
hover: -translate-y-0.5 border-brand-blue/30 shadow-elevated
```

### Metric Cards (KPI tiles)

```
kpi-card class
Icon: 44x44 rounded-xl colored bg, white icon
Label: text-xs uppercase tracking-wide text-brand-muted
Value: text-2xl/3xl font-semibold text-brand-deep
Delta badge: pill bg-emerald-50 text-emerald-700 or bg-red-50 text-red-700
Sparkline: bottom of card, 40px height
```

### Modals

```
Overlay: bg-black/50 backdrop-blur-sm
Modal: bg-white rounded-2xl p-6 shadow-elevated max-w-lg
Header: text-lg font-semibold text-brand-deep
Footer: flex gap-3 justify-end
```

### Drawers

```
Slide from right: w-[440px] or w-[560px]
bg-white shadow-elevated
Header: sticky, border-b, px-6 py-4
Body: px-6 py-5 overflow-y-auto
Footer: sticky bottom-0, border-t, px-6 py-4
```

### Insight Panels (right-side)

```
border-l border-brand-border bg-slate-50/60 p-5 w-[280px]
Section title: text-xs font-semibold uppercase tracking-wide text-brand-muted mb-3
Stat rows: label + value side-by-side
```

### Data Tables

```
.data-table class
thead: text-xs uppercase tracking-wide text-brand-muted border-b
tbody tr: border-b border-brand-border hover:bg-slate-50/60
Row actions: opacity-0 group-hover:opacity-100 justify-end
```

### Empty States

```
EmptyState component: border-dashed border-brand-border rounded-lg py-14 text-center
Icon: h-12 w-12 bg-blue-50 text-brand-blue rounded-lg mb-4
Title: text-base font-semibold text-brand-deep
Description: text-sm text-brand-muted max-w-sm
```

### Page Header

```
PageHeader component: title (text-2xl font-semibold text-brand-deep) + subtitle + meta pills + action button
```

---

## Style Guidelines

**Style:** Dark Sidebar + Light Canvas (WorkVanta Standard)

**NOT:** Full dark mode, full light mode, glassmorphism

**Key Effects:**
- Gradient sidebar nav active states: `bg-gradient-to-r from-brand-violet to-brand-blue`
- Gradient CTAs: `bg-gradient-to-r from-brand-blue to-brand-violet`
- Subtle card hover: `hover:-translate-y-0.5 hover:shadow-elevated`
- Backdrop blur topbar: `bg-white/90 backdrop-blur`

### Required Page States

Every page must handle:
```
loading    → LoadingSkeleton component
empty      → EmptyState component (border-dashed, centered)
error      → ErrorState component
setup-required → SetupRequiredState component (amber border/bg)
upgrade-required → UpgradeRequiredState component (violet border/bg)
permission-denied → PermissionDeniedState (or redirect to /app/no-access)
```

---

## Anti-Patterns (Do NOT Use)

- ❌ Fake data, hardcoded metrics, mock API responses
- ❌ Full dark mode canvas (sidebar is dark, canvas is light)
- ❌ Emojis as icons — use Lucide React SVG icons only
- ❌ Hardcoded workspace/business names in page content
- ❌ Missing cursor:pointer on clickable elements
- ❌ Layout-shifting hover transforms (scale on cards)
- ❌ Low contrast text (minimum 4.5:1)
- ❌ Duplicate components (check `/src/components/ui/` before creating new)
- ❌ Breaking existing Supabase/RLS/server-action logic

---

## Pre-Delivery Checklist

- [ ] All data from real Supabase queries (no fake/static values)
- [ ] No emojis as icons (Lucide SVG only)
- [ ] cursor-pointer on all clickable/interactive elements
- [ ] Hover states use opacity/color/shadow (not scale)
- [ ] All pages have loading, empty, and error states
- [ ] Setup-required state where the feature needs workspace config
- [ ] Responsive: works at 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind topbar (use DashboardShell padding)
- [ ] No TypeScript errors
- [ ] No ESLint errors
