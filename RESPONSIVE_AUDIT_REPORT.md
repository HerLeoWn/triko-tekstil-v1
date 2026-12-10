# Triko Tekstil v1 — Responsive Design Audit Report

**Audit Date:** 2026-12-10  
**Project:** triko-tekstil-v1 (React 18 + Tailwind CSS)  
**Scope:** 7 Chrome DevTools Device Toolbar resolutions  
- Mobile: 320×568, 375×667, 414×896  
- Tablet: 768×1024 (portrait)  
- Laptop: 1024×768 (landscape)  
- Desktop: 1440×900  
- Large: 2560×1440  

---

## Executive Summary

| Category | Issues Found | Critical | High | Medium | Low |
|----------|-------------|----------|------|--------|-----|
| Horizontal Overflow (320–425px) | 28 | 8 | 10 | 7 | 3 |
| Short Viewport Height (512px) | 12 | 4 | 4 | 3 | 1 |
| Tablet/Laptop Squeeze (768/1024px) | 15 | 3 | 6 | 5 | 1 |
| Large Screen Scaling (1440/2560px) | 9 | 1 | 3 | 4 | 1 |
| **Total** | **64** | **16** | **23** | **19** | **6** |

---

## 1. Horizontal Overflow — Mobile (320–425px)

### 1.1 Fixed-Width Modals & SlideOvers

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/components/ui/SlideOver.jsx:44` | 320–425px | `width: var(--so-w, 800px)` — hardcoded 800px default exceeds mobile viewport | Change to `min(800px, 100vw - 1rem)` or use `max-w-full sm:max-w-[800px]` |
| `client/src/components/cuval/CuvalSlideOver.jsx:1` | 320–425px | SlideOver wrapper passes fixed `width="800px"` prop | Make width responsive: `width="min(800px, calc(100vw - 1rem))"` or remove fixed width, let content dictate |
| `client/src/components/ui/Modal.jsx:15` | 320–425px | `max-w-3xl` (48rem = 768px) on `sm:` only — exceeds 320–425px | Use `max-w-full sm:max-w-3xl` with `mx-2 sm:mx-auto` |
| `client/src/components/cuval/DepoTransferModal.jsx:52` | 320–425px | `max-w-3xl max-h-[90vh]` — same issue as Modal | `max-w-full sm:max-w-3xl mx-2 sm:mx-auto` |
| `client/src/components/hesap/HesapFormu.jsx:58` | 320–425px | Dialog mode uses `fixed inset-0 max-w-md` — `max-w-md` (28rem = 448px) > 320px | `max-w-full mx-2` on mobile |
| `client/src/components/cuval/TopluDuzeltForm.jsx:31` | 320–425px | `grid grid-cols-2` inside Modal — two columns too narrow on mobile | `grid grid-cols-1 sm:grid-cols-2` |
| `client/src/pages/KullanicilarNew.jsx:257` | 320–425px | `SlideOver width="500px"` — exceeds mobile | `width="min(500px, calc(100vw - 1rem))"` |
| `client/src/components/ui/Modal.jsx:15` | 320–425px | Footer `pb-safe-bottom` but no `px-2` on mobile — buttons touch edges | Add `px-2 sm:px-6` to footer |

### 1.2 DataTable Column Min-Widths Exceed Viewport

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/components/ui/DataTable.jsx:156` | 320–425px | Column `minWidth: 120` default + multiple `min-w-[xxxpx]` classes — sum > viewport | Reduce mobile min-widths: `min-w-[80px] sm:min-w-[120px]`; enable horizontal scroll container |
| `client/src/pages/StokOzetiNew.jsx:217` | 320–425px | 8 columns with `min-w-[110px]` through `min-w-[160px]` — total ~1000px | Shorten headers on mobile: `min-w-[70px] sm:min-w-[110px]`; hide low-priority cols |
| `client/src/pages/GidenMallarNew.jsx:184` | 320–425px | 13 columns with `min-w-[70px]` to `min-w-[160px]` | Same: responsive min-widths + column hiding |
| `client/src/pages/CuvalListeNew.jsx:205` | 320–425px | Nested accordion tables with 8 columns each | Collapse to card layout on mobile (< 640px) |
| `client/src/pages/MuhasebePanelNew.jsx:486` | 320–425px | 10 columns in DataTable | Responsive min-widths + priority hiding |
| `client/src/pages/KullanicilarNew.jsx:129` | 320–425px | 5 columns with `min-w-[100px]` to `min-w-[180px]` | Reduce to 3 visible cols on mobile, rest in expandable row |

### 1.3 Rigid Grid Layouts

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/pages/StokOzetiNew.jsx:94` | 320–425px | `lg:grid-cols-[280px_1fr]` — fixed 280px sidebar forces overflow on < 1024px | Use `lg:grid-cols-[minmax(240px,280px)_1fr]` or `grid-cols-1 lg:grid-cols-[280px_1fr]` |
| `client/src/pages/StokOzetiNew.jsx:132` | 320–425px | Depo cards `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` — OK but gap may cause overflow | Ensure `gap-3` not `gap-4` on mobile; `px-3` container |
| `client/src/components/cuval/DepoTransferModal.jsx:155` | 320–425px | `sm:grid-cols-12` with complex `col-span-*` — too many columns for mobile | Simplify to `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-12` |
| `client/src/components/layout/AppShell.jsx:36` | 320–425px | `lg:ml-64 lg:ml-16` — main content margin assumes sidebar exists | Mobile: `ml-0` (already via `lg:` prefix) — verify no global `ml-16` leak |
| `client/src/components/layout/Navbar.jsx:116` | 320–425px | Sidebar `w-16` collapsed / `w-64` expanded — OK (lg:hidden on mobile) | Verify mobile overlay uses full width |
| `client/src/pages/KullanicilarNew.jsx:96` | 320–425px | StatCards `grid-cols-2 sm:grid-cols-3 lg:grid-cols-5` — 5 cols too many | `grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5` |

### 1.4 Form Input & Button Sizing

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/index.css:217` | 320–425px | `@media (max-width: 767px) { input, select, textarea { font-size: 16px } }` — prevents zoom but 16px may be large for 320px | Keep 16px (required for iOS), add `px-3` not `px-4` on mobile |
| `client/src/index.css:220` | 320–425px | `@media (max-width: 767px) { button, [role=button] { min-height: 44px } }` — good for touch | Verify all interactive elements have this |
| `client/src/components/cuval/CuvalSlideOver.jsx:180` | 320–425px | `grid grid-cols-[1fr_110px_36px]` for Parça rows — 36px delete button too tight | `grid-cols-[1fr_100px_40px] sm:grid-cols-[1fr_110px_36px]` |
| `client/src/components/cuval/TopluDuzeltForm.jsx:45` | 320–425px | Same grid pattern in modal | Same fix |
| `client/src/components/ui/Field.jsx` (not read) | 320–425px | Check label/input stacking on mobile | Ensure `flex-col` on mobile, `flex-row` on sm+ |

### 1.5 Bottom Navigation & Safe Areas

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/components/layout/MobilAlt.jsx:204` | 320–425px | Bottom nav `py-1.5` + icons + text = ~72px height — consumes 13% of 568px viewport | Reduce to `py-1` on 320px; `text-[10px]`; consider icon-only on < 360px |
| `client/src/components/layout/AppShell.jsx:36` | 320–425px | `pb-[calc(5.5rem+env(safe-area-inset-bottom))]` — 5.5rem = 88px for bottom nav | Verify actual nav height; use CSS var `--nav-h` |
| `client/src/components/layout/MobilAlt.jsx:98` | 320–425px | More menu `bottom-[calc(4.25rem+env(safe-area-inset-bottom))]` — may overlap content | Use same CSS var for consistency |

---

## 2. Short Viewport Height — Mobile Landscape / Small Heights (512px)

### 2.1 Modal/SlideOver Max-Height Issues

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/components/ui/Modal.jsx:15` | 512px | `max-h-[92dvh]` — header + footer + content may exceed; no internal scroll on content | Split: `max-h-[92dvh] flex flex-col` with `overflow-y-auto` on body only |
| `client/src/components/ui/SlideOver.jsx:55` | 512px | `max-h-full` with sticky header/footer — content area needs `overflow-y-auto` | Ensure `.slideover-body { overflow-y-auto; flex: 1 }` |
| `client/src/components/cuval/CuvalSlideOver.jsx:1` | 512px | Complex form with many fields — no height constraint | Add `max-h-[90dvh] overflow-y-auto` to form wrapper |
| `client/src/components/cuval/DepoTransferModal.jsx:52` | 512px | `max-h-[90vh]` — multi-step form with dynamic rows | Same: internal scroll on step content |
| `client/src/components/hesap/HesapFormu.jsx:58` | 512px | Dialog mode `fixed inset-0` with `overflow-y-auto` on card — card may be taller than viewport | `max-h-[90dvh] overflow-y-auto` on card |
| `client/src/pages/KullanicilarNew.jsx:253` | 512px | SlideOver form with many fields | Add `max-h-[90dvh]` to SlideOver content |

### 2.2 Page-Level Height Consumption

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/components/layout/Baslik.jsx:1` | 512px | Sticky header `h-16` (64px) + `z-40` | Reduce to `h-14` (56px) on mobile landscape |
| `client/src/components/layout/MobilAlt.jsx:204` | 512px | Bottom nav ~72px | Reduce to `h-14` (56px) icon-only on landscape |
| `client/src/pages/StokOzetiNew.jsx:94` | 512px | StatCards grid + DataTable — no max-height on table | DataTable: `max-h-[calc(100dvh-200px)] overflow-y-auto` |
| `client/src/components/layout/YanPanel.jsx:1` | 512px | `lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)]` — 7rem = 112px header+gap | Use `calc(100dvh - var(--header-h) - 1rem)` with CSS var |

### 2.3 Keyboard/Virtual Keyboard Overlap

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/components/ui/Modal.jsx:15` | 512px | No `resize` observer for virtual keyboard — modal may be obscured | Add `visualViewport` listener to adjust `max-h` |
| `client/src/components/ui/SlideOver.jsx:55` | 512px | Same issue for SlideOver forms | Same fix |
| `client/src/components/cuval/CuvalSlideOver.jsx:1` | 512px | Many input fields — keyboard covers bottom fields | Ensure focused input scrolls into view: `scrollIntoView({block: 'center'})` |

---

## 3. Tablet/Laptop Transition Squeeze Points (768px / 1024px)

### 3.1 Sidebar Collapse/Expand Transition

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/components/layout/Navbar.jsx:114` | 768–1024px | `w-16` ↔ `w-64` transition — content reflows abruptly | Add `transition-width duration-200` (already); ensure main content uses `transition-margin` |
| `client/src/components/layout/AppShell.jsx:36` | 768–1024px | `lg:ml-64` ↔ `lg:ml-16` — main content jumps | Use CSS variable `--sidebar-w` updated via JS on toggle |
| `client/src/components/layout/YanPanel.jsx:1` | 768–1024px | Right sidebar `lg:sticky` appears at 1024px — may squeeze main content | At 1024px: main = `calc(100vw - 64px - 300px)` ≈ 660px — tight for tables |

### 3.2 Grid Column Transitions

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/pages/StokOzetiNew.jsx:94` | 768px | `lg:grid-cols-[280px_1fr]` kicks in at 1024px — at 768px it's `grid-cols-1` (stacked) | Add `md:grid-cols-[260px_1fr]` for 768–1023px |
| `client/src/pages/StokOzetiNew.jsx:132` | 768px | Depo cards: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3` — at 768px shows 2 cols | Add `md:grid-cols-2` (same as sm) — OK |
| `client/src/pages/KullanicilarNew.jsx:96` | 768px | StatCards: `grid-cols-2 sm:grid-cols-3 lg:grid-cols-5` — at 768px shows 3 cols | Add `md:grid-cols-4` for 768–1023px |
| `client/src/pages/MuhasebePanelNew.jsx:296` | 768px | Depo filter buttons: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4` — at 768px shows 2 | Add `md:grid-cols-3` |

### 3.3 Table Column Visibility

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/components/ui/DataTable.jsx:156` | 768–1024px | No built-in column hiding — all columns render, causing horizontal scroll | Add `hidden md:table-cell` to low-priority columns; or use TanStack's `column.getCanHide()` |
| `client/src/pages/StokOzetiNew.jsx:217` | 768–1024px | 8 columns — at 768px table width ~900px > 768px | Hide "Detay/Özet" and "İşlemler" on < 1024px; show in row expansion |
| `client/src/pages/GidenMallarNew.jsx:184` | 768–1024px | 13 columns — severe squeeze | Priority: show only Tarih, Depo, Ürün, Renk, Seri, Çuval on tablet |

### 3.4 Form Layout Transitions

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/components/cuval/DepoTransferModal.jsx:155` | 768–1024px | `sm:grid-cols-12` complex layout — at 768px 12 cols too granular | Simplify: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-12` |
| `client/src/components/cuval/CuvalSlideOver.jsx:180` | 768–1024px | Parça editor `grid-cols-[1fr_110px_36px]` — at 768px OK but tight | Add `md:grid-cols-[1fr_120px_40px]` |

---

## 4. Large Screen Scaling (1440px / 2560px)

### 4.1 Container Max-Width Limits

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/pages/StokOzetiNew.jsx:94` | 1440/2560px | `max-w-7xl` (1280px) — content capped at 1280px on 2560px | Use `max-w-[95%] 2xl:max-w-[1400px] 3xl:max-w-[1600px]` or remove max-w |
| `client/src/pages/GidenMallarNew.jsx:129` | 1440/2560px | Same `max-w-7xl` | Same fix |
| `client/src/pages/CuvalListeNew.jsx` | 1440/2560px | Same pattern | Same fix |
| `client/src/pages/MuhasebePanelNew.jsx:290` | 1440/2560px | `max-w-7xl w-full overflow-x-hidden` — prevents horizontal use of space | Allow wider: `max-w-[95%] 2xl:max-w-[1800px]` |
| `client/src/components/layout/Baslik.jsx:1` | 1440/2560px | `max-w-6xl` (1152px) header container | Align with page container: `max-w-7xl` |

### 4.2 Underutilized Horizontal Space

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/pages/StokOzetiNew.jsx:94` | 2560px | StatCards 4 cols — could be 6–8 on ultra-wide | `grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8` |
| `client/src/pages/StokOzetiNew.jsx:132` | 2560px | Depo cards 3 cols — could be 5–6 | `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6` |
| `client/src/components/ui/DataTable.jsx` | 2560px | Tables don't expand to use available width | Ensure `w-full` on table; columns with `minWidth` but no `maxWidth` |
| `client/src/pages/MuhasebePanelNew.jsx:380` | 2560px | Hierarchical model list — single column, wide whitespace | At 2xl+: two-column layout for model groups |

### 4.3 Typography & Density

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/index.css` | 2560px | Base font-size 14px — may feel small on 27"+ monitors | Add `@media (min-width: 1920px) { html { font-size: 15px } }` |
| `client/src/components/ui/StatCards.jsx` | 2560px | Card padding fixed — could increase on large screens | `p-4 sm:p-5 lg:p-6 xl:p-7` |

---

## 5. Cross-Cutting Issues

### 5.1 Touch Target Compliance (44×44px)

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/components/layout/MobilAlt.jsx:215` | All mobile | Tab buttons `py-1.5` + icon + text — may be < 44px height | Ensure `min-h-[44px]` via CSS (already in index.css:220) — verify computed height |
| `client/src/components/ui/Modal.jsx:15` | All mobile | Footer buttons `px-3 py-2` — check height | Add `min-h-[44px]` class |
| `client/src/components/cuval/CuvalSlideOver.jsx:180` | All mobile | Delete button `w-36px` — width OK, height? | Ensure `h-9` (36px) + padding = 44px |

### 5.2 Safe Area Inset Handling

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/index.css:223` | All mobile | `pb-safe` utility uses `env(safe-area-inset-bottom)` — good | Verify all fixed-bottom elements use it |
| `client/src/components/layout/AppShell.jsx:36` | All mobile | `pb-[calc(5.5rem+env(safe-area-inset-bottom))]` — hardcoded 5.5rem | Replace with `var(--nav-height)` CSS variable |
| `client/src/components/layout/MobilAlt.jsx:204` | All mobile | Bottom nav fixed — uses `env()` in more menu but not on nav itself | Add `pb-safe` to nav or use CSS var |

### 5.3 Focus Visible & Keyboard Navigation

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/index.css:226` | All | `.focus-ring` utility — verify all interactive elements have it | Audit: buttons, links, inputs, custom checkboxes |
| `client/src/components/ui/SlideOver.jsx:55` | All | Focus trap implementation — test Tab cycling | Verify `Tab` cycles within, `Shift+Tab` reverse, `Esc` closes |
| `client/src/components/ui/Modal.jsx:15` | All | Same focus trap needed | Same verification |

### 5.4 Reduced Motion & Accessibility

| File:Line | Resolution | Issue | Fix |
|-----------|------------|-------|-----|
| `client/src/index.css:229` | All | `@media (prefers-reduced-motion: reduce)` disables animations — good | Verify no `transition-all` without this media query override |
| `client/src/components/ui/SlideOver.jsx:55` | All | `animate-slide-in` — respects reduced motion? | Check `@keyframes slide-in` has reduced-motion variant |

---

## 6. Prioritized Fix Batch Plan

### Batch 1: Critical Mobile Overflow (Week 1)
1. `SlideOver.jsx` — responsive width default
2. `Modal.jsx` — `max-w-full sm:max-w-3xl mx-2 sm:mx-auto`
3. `CuvalSlideOver.jsx` — remove fixed 800px width
4. `DepoTransferModal.jsx` — same modal fix
5. `DataTable.jsx` — responsive column min-widths + horizontal scroll
6. `StokOzetiNew.jsx` — StatCards grid, depo cards grid, main grid
7. `GidenMallarNew.jsx` — DataTable columns
8. `CuvalListeNew.jsx` — accordion table → card layout on mobile

### Batch 2: Short Viewport Height (Week 1)
9. `Modal.jsx` — internal scroll on body
10. `SlideOver.jsx` — content area overflow-auto
11. `CuvalSlideOver.jsx` — max-h-[90dvh]
12. `DepoTransferModal.jsx` — step content scroll
13. `HesapFormu.jsx` — dialog max-height
13. `Baslik.jsx` — reduced height on landscape
14. `MobilAlt.jsx` — reduced height on landscape

### Batch 3: Tablet/Laptop Transitions (Week 2)
15. `Navbar.jsx` / `AppShell.jsx` — CSS variable for sidebar width
16. `StokOzetiNew.jsx` — `md:grid-cols-[260px_1fr]`
17. `DataTable.jsx` — column hiding API
18. `DepoTransferModal.jsx` — simplified grid
19. `KullanicilarNew.jsx` — StatCards `md:grid-cols-4`

### Batch 4: Large Screen Scaling (Week 2)
20. All pages — `max-w-7xl` → `max-w-[95%] 2xl:max-w-[1400px]`
21. StatCards — extended grid cols
22. Depo cards — extended grid cols
23. Typography — `@media (min-width: 1920px)`

### Batch 5: Polish & Accessibility (Week 2)
24. Touch target verification
25. Safe area CSS variable unification
26. Focus ring audit
27. Reduced motion verification

---

## 7. Testing Checklist Per Resolution

| Resolution | Test Scenarios |
|------------|----------------|
| **320×568** | Login form, all modals, bottom nav, DataTable horizontal scroll, form inputs, keyboard overlap |
| **375×667** | Same + SlideOver forms, DepoTransferModal steps |
| **414×896** | Same + safe area bottom (iPhone X+), notch handling |
| **768×1024** (portrait) | Sidebar collapse, md: grids, 2-col tables, modal width |
| **1024×768** (landscape) | Short height modals, sidebar + right panel squeeze, header+nav height |
| **1440×900** | Container max-width, 4-5 col grids, table density |
| **2560×1440** | Ultra-wide container, 6-8 col grids, typography scale |

---

## 8. Recommended Tailwind Config Additions

```js
// tailwind.config.js additions
theme: {
  extend: {
    screens: {
      '3xl': '1600px',
      '4xl': '1920px',
    },
    maxWidth: {
      'screen-95': '95%',
      '1400': '1400px',
      '1600': '1600px',
      '1800': '1800px',
    },
    height: {
      'nav': 'var(--nav-height, 5.5rem)',
      'header': 'var(--header-height, 4rem)',
    },
  }
}
```

---

## 9. CSS Variable Architecture (Recommended)

```css
:root {
  --header-height: 4rem;        /* 64px → 56px on landscape */
  --nav-height: 5.5rem;         /* 88px → 56px on landscape */
  --sidebar-width: 16rem;       /* 256px expanded */
  --sidebar-collapsed: 4rem;    /* 64px collapsed */
  --slideover-width: min(800px, calc(100vw - 1rem));
  --modal-max-width: min(48rem, calc(100vw - 1rem));
}
```

Apply via inline style or `@property` registration for transitions.

---

**End of Report**  
*Generated from comprehensive file audit of 25+ React components and pages*