# AGENTS.md — Development Guidelines & System Architecture Rules for House Registration System

Whenever Antigravity works on this repository, all code edits, architecture designs, and refactoring MUST strictly adhere to the following rules:

---

## 1. Clean Code & Modular Architecture
- **Component-Based Structure**: Avoid monolithic files. Break down large files (>300 lines) into clean, single-responsibility modular subcomponents (e.g. separates UI views, forms, filters, tables, modals, and custom hooks).
- **Shared Component Library**: All reusable UI controls (tables, hierarchy trees, type managers, slide-over drawers, PDF preview modals, pagination, search bars) MUST be located in `frontend/src/components/common/` (e.g., `DataTable`, `HierarchyTree`, `TypeManager`, `SlideOverForm`, `PdfPreviewModal`).
- **Direct Modular Imports**: All feature pages MUST import directly from `@/components/common/`. NEVER write inline duplicate component logic, hardcoded copies, or temporary re-export subfolders (such as `components/JurisdictionTable.tsx`).
- **No Unused or Duplicate Code**: Remove obsolete, commented-out, duplicate, or mock/hardcoded implementation stubs. Keep the codebase lean and production-grade.
- **Strict Separation of Concerns**: Keep business logic in backend Actions/Services or frontend custom hooks, controllers, and state stores. UI components must focus purely on layout and user interaction.

---

## 2. Zero Hardcoding — Dynamic System Configuration & Global Tailwind Color Classes
- **Mandatory Global CSS Token Usage**: ALL styling (colors, backgrounds, borders, focus rings, badges, buttons, text, accents) across every single page and component MUST strictly use the global Tailwind theme class names connected to CSS variables (`var(--color-app-...)`). NEVER write inline raw hex codes (`#003049`, `#669BBC`, `#C1121F`, etc.), inline RGB/HSL values, or Tailwind arbitrary bracket classes (`bg-[#...]`, `text-[#...]`, `border-[#...]`):
  - `bg-app-dark`, `text-app-dark`, `border-app-dark` (Primary Dark Base / Headers, hero banners, dark surfaces, and primary text)
  - `bg-app-muted`, `text-app-muted`, `border-app-muted` (Secondary Muted / Labels, secondary text, subtle borders, and accents)
  - `bg-app-accent`, `text-app-accent`, `border-app-accent` (Primary Action Accent / Buttons, active tabs, required badges, brand accents)
  - `bg-app-accent-dark`, `text-app-accent-dark`, `border-app-accent-dark` (Dark Accent / Hover states, destructive actions, dark badges)
  - `bg-app-success`, `text-app-success`, `border-app-success` (Success / Back buttons, approved status badges, verified pills)
  - `bg-app-success-hover`, `text-app-success-hover`, `border-app-success-hover` (Success Hover / Interactive hover states for success actions)
  - `bg-app-light`, `text-app-light`, `border-app-light` (Light Accent / Papaya Whip `#FDF0D5` for map watermarks, subtle highlights)
  - `bg-app-surface`, `text-app-surface`, `border-app-surface` (Clean White Page Background & Container Canvas `#ffffff`)
  - `bg-white`, `text-white`, `bg-slate-50`, `bg-slate-100`, `bg-slate-200`, `bg-slate-300`, `border-slate-200`, `border-slate-300` for neutral structural surfaces and dividers.
- **Global Dynamic Typography Tokens**: All typography MUST use the global font family utilities connected to CSS variables (`var(--font-...)`). NEVER write inline `style={{ fontFamily: '...' }}` or arbitrary font classes:
  - `font-sans` (`var(--font-sans)` / **Inter**): Standard body, inputs, buttons, tables, specification sheets, and form controls.
  - `font-display` (`var(--font-display)` / **Outfit**): Hero banners, high-level headers, and display statistics.
  - `font-mono` (`var(--font-mono)` / **JetBrains Mono**): Cadastre UPI codes, parcel IDs, coordinates, block codes, and hash tokens.
- **Theme-Switching Architecture**: Because all color classes and font families reference CSS variables (`var(--color-app-...)` and `var(--font-...)`), switching themes (e.g. from Deep Space Blue / Brick Red to Forest Green, Royal Indigo, or High-Contrast Slate) only requires changing the CSS variable definitions in `:root` / `theme.css`. Hardcoded colors or inline fonts break theme-switching and are strictly forbidden.
- **Page & Table Backgrounds**: Page backgrounds, container wrappers, table rows, cards, and modals MUST use clean white (`bg-white`) / light neutral (`bg-slate-50`), identical to table backgrounds (NEVER use yellow, beige, or Papaya Whip for page backgrounds).
- **Dynamic Types & Hierarchies**: All domain types (such as jurisdiction types, allowed parent-child hierarchy rules, property categories, service step types, etc.) MUST be managed dynamically in database tables with API endpoints for CRUD management.
- **Configurable Validation**: Backend form requests and frontend dropdowns must dynamically fetch allowed types and hierarchical restrictions from database models/APIs rather than static constants or hardcoded arrays.

---

## 3. Production Scalability & Database High Performance
- **Optimized Queries & Indexing**: Ensure all foreign keys, composite filters (`parent_id`, `type`, `code`, `is_active`, `full_path_code`), and search fields have proper database indexes. Eager-load relations with selected lightweight columns (`id, name, type, code, level, parent_id, is_active`) to keep JSON response payloads minimal.
- **Efficient Hierarchy Queries**: Tree structures must use optimized traversal (e.g., path indexing via `full_path_code`, CTE recursive queries, or indexed adjacency lists with lazy-loading) to efficiently query subtrees without crashing memory on large scale (hundreds of thousands of nodes).
- **Pagination & Bulk Operations**: All API list endpoints must default to server-side pagination. Bulk operations must be processed within database transactions with chunked batch operations.

---

## 4. Dynamic Role-Based Access Control (RBAC) & Data Scoping
- **Jurisdiction-Scoped Permissions**: User roles and permissions must be scoped to specific nodes in the jurisdiction tree (e.g., Regional Admin vs Woreda Clerk vs Kebele Officer).
- **Hierarchical Inheritance**: High-level roles inherit data access down their jurisdiction subtree using system scope middleware.
- **Audit Logging**: Every mutation (create, update, delete, status change) must generate structured audit log events tracking `user_id`, `jurisdiction_id`, `ip_address`, and `changes`.

---

## 5. Frontend & UI/UX Excellence
- **TypeScript Strictness**: Use precise TypeScript types; avoid `any`.
- **Responsive & Accessible**: Layout containers must use `w-full max-w-full` without hardcoded pixel boundaries so pages dynamically adjust when sidebars collapse without leaving empty gaps.
- **Unified State Management**: React Query for async API caching/invalidation and Zustand for global UI/session state.

---

## 6. Strict Design System & Visual Consistency Mandate
- **Zero Generic Framework Colors**: NEVER use Tailwind default blue (`blue-500`, `blue-600`, `indigo`), generic sky/purple tones, or default browser scrollbars/buttons.
- **Zero Rounded Corners**: All buttons, badges, input fields, cards, table rows, tree nodes, tags, and modals MUST use sharp `rounded-none` geometry everywhere.
- **Solid Table Headers**: All tables MUST feature a solid gray header (`bg-slate-300 text-app-dark border-b border-app-muted`).
- **Consistent Selection Highlights**: Selected tree nodes, active table rows, type manager items, and list items MUST use smooth neutral selection (`bg-slate-100 border-l-[3.5px] border-app-muted text-app-dark font-bold`) across all management interfaces (NEVER use red backgrounds or red left borders on row/node selection).
- **Arrow Hierarchy Formatting**: All parent-child and type-level displays MUST use arrow formatting (`Type → Level`), NEVER slashes (`/`).
- **Icon & Background Cleanliness**: Remove unnecessary icon clutter, colored dot indicators, and emojis (`⛔`) from text badges, status pills, and list headers. Remove heavy card background wrappers and gray fill boxes from static text.
- **Left-to-Right Field & Specification Alignment**: All detail field rows, specification sheets, and metadata values across all detail and tab pages MUST strictly follow left-to-right alignment (`text-left break-words`). Labels must be fixed on the left (`w-48 sm:w-56 shrink-0 text-left`) with values starting immediately adjacent (`flex items-baseline gap-4 min-w-0`). NEVER push detail values to the far right margin via `justify-between` or use right-aligned text (`text-right`) for property/jurisdiction attributes.

---

## 7. Slide-Over Form Scoping & Back Button Mandates
- **Slide-Over Forms & Drawers Placement**: Slide-over forms and drawers MUST ALWAYS open scoped inside the main page / body content container below the top header navigation bar (NEVER z-index over top navigation headers or obscure breadcrumb navigation).
- **Hidden Sticky Scrollbars**: NEVER show default browser or sticky scrollbars. Always hide scrollbars using custom `no-scrollbar` or `overflow-hidden` utilities.
- **Back Button Color Standard**: All Back buttons across detail, edit, and breadcrumb pages MUST consistently use Emerald Green (`bg-app-success hover:bg-app-success-hover text-white`), always appearing alongside the dynamic level breadcrumb (System Root → Sub-City → Woreda 01 → Kebele 02).

---

## 8. Page Header, Action Buttons & Filter Toolbar Standard
- **Breadcrumb & Add Button Placement**: Primary creation/registration action buttons (e.g. `+ Add Property`, `+ Add Jurisdiction`, `+ Add Road`) MUST ALWAYS be placed on the **right side of the breadcrumb line** via the reusable `<Breadcrumb actionButton={...} />` component (NEVER inside dark hero banners or floating randomly).
- **Emerald Green Back Button**: All breadcrumb lines MUST feature an Emerald Green Back button (`bg-app-success hover:bg-app-success-hover text-white`) on the left side alongside the dynamic level breadcrumb trail (`System Root → Sub-City → Woreda 01 → Kebele 02`).
- **Thin Dark Navy Hero Banner with Dotted Matrix World Map**: Hero header banners MUST use Dark Navy (`bg-app-dark text-white overflow-hidden`) with the Hexagonal Dotted Matrix World Map SVG Mask and architectural grid pattern overlay (`linear-gradient(#fff 1px, transparent 1px)`).
- **Attached Zero-Gap Stat Bar**: Stat bars underneath hero banners MUST attach directly with zero gap (`border-t-0`). Stat bar items MUST display pure clean text with NO leading icons or colored dot indicators.
- **Unified Filter Toolbar**: Filter toolbars across all list pages MUST feature a consistent clean layout: Search Input (left) + Category/Type Dropdowns + Status Dropdown + Clear Filters button, with Import/Export CSV & Column Toggle Menu on the right side separated by a vertical border (`border-l border-app-muted/30`). NEVER add redundant `Sort:` dropdown controls.
