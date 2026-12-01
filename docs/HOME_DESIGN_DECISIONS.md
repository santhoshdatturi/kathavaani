# Home Page Design Decisions

Design principles, wording, visual conventions, and interaction rules established during the implementation of the Katha Vaani home page.

## 1. Branding, Audience & Wording

- **Consistent naming**: Always write **`Katha Vaani`** and **`katha`** (never `Khatha` or `khata`).
- **Shopkeeper-first English only**: Write in plain, everyday language for store owners and merchants. Never explain internal architecture, AI models, databases, or developer concepts. All website UI stays in English; multilingual support is what the AI understands when the merchant speaks, never a language-switcher or multi-language UI section.
- **Core promise first**: Lead with `"Track credit easily, given or taken."` and `"Speak • Glance • Approve"`. Make it immediately clear that Katha Vaani tracks both **customer credit** (money to collect) and **supplier payables** (stock credit owed).
- **Natural item-based voice examples**: Spoken demo phrases should include real shop items or reasons (for example, `"Ramesh bought groceries for 500"`, `"Took 2,400 rice and oil stock from Balaji Traders"`, `"Ramesh took groceries for 500, Anita paid 400, and Kiran took sugar and tea for 250"`).
- **Standard balance & batch wording**:
  - Use **`To collect`**, **`To pay`**, and **`Advance`** (with `-` prefix) across party headers, two-sided katha summaries, and dashboard cards.
  - Use `"two or more"` rather than `"two or three"` when describing batch entries.
  - Include a `"Mobile app coming soon"` notice in the closing CTA.
- **Short, scannable copy & punctuation**:
  - Keep descriptions to 1–2 concise lines and bullet points to single-line phrases.
  - Avoid em-dashes (`—`), semicolons (`;`), colons (`:`) in UI labels, and `...` in loading states (use an animated spinner + plain text such as `Analyzing` or `Saving`).
  - Strictly no emojis; use `lucide-react` icons (including section eyebrow icons such as `EyeIcon`, `LayersIcon`, `GitForkIcon`, `BellRingIcon`, `BarChart3Icon`, and `HistoryIcon`).

## 2. Theme Tokens, Typography & Visual Style

- **Strict theme tokens**: Use only the semantic CSS variables from `src/index.css` (`bg-background`, `text-foreground`, `bg-card`, `text-card-foreground`, `bg-muted`, `text-muted-foreground`, `text-primary`, `bg-primary`, `text-destructive`, `bg-destructive`, `border-border`). Never hardcode raw hex colors or decorative purple/pink gradients.
- **Anti-stacking card discipline**: Do not nest bordered cards inside bordered cards. Interactive stages use a flat, borderless surface (`bg-muted/35`) so the actual app UI cards (`border border-border bg-card`) stand out cleanly without visual clutter.
- **Typography**:
  - Use `font-sans` (`Figtree Variable`) across all home page headings, eyebrows, UI previews, party cards, timestamps, and numbers (`tabular-nums`).
  - Avoid `font-mono` on the home page.
- **Brand watermark**: A subtle, tilted `BrandLogo` (`opacity-[0.07] dark:opacity-[0.06] -rotate-12`) anchored cleanly in the bottom-right of the hero section adds brand identity without competing with foreground content.

## 3. UI Resemblance & Section-by-Section Rules

Every interactive preview must look and behave like the actual Katha Vaani app using live UI and mock data (no static screenshots):

- **Demo assets**: Store all demo portraits and shop photos under `public/demo/`. Never use initials-only letter circles when showing party rows—use real portraits for customers and mix shop/storefront photos with person portraits for suppliers. Keep party details consistent across sections.
- **Hero (`HeroVoiceDemo`)**: Mirrors `FloatingVoiceButton`, `TransactionFormDialog`, and `/party/:id` (header + latest 3 dated transactions aligned to the top of the stage).
- **Two-sided katha (`HomeLedgerSection`)**: Shows 5 customers and 5 suppliers with phone numbers or aliases/tags under names (not dates), plus **`To collect` / `Advances`** and **`To pay` / `Advances`** summary totals.
- **At a glance (`HomeVisualGuideSection`)**: Side-by-side `/party/:id` cards for Customer and Supplier with at least 3 dated transactions and a separate arrow/`-` legend underneath each. Never display both a positive due balance and an advance on the same party card.
- **Batch voice entry (`HomeBatchVoiceSection`)**: Mirrors `BatchVoiceReviewDialog` with the exact `Customer transactions` (`3 entries detected`) header, `0:03` voice note pill (without an `"Attach voice proof"` toggle), and top-aligned `/customers` balance updates after saving.
- **Same-name clarity (`HomeDisambiguationSection`)**: Mirrors `CustomerDisambiguationDialog` (`Open supplier`, `Multiple matches for ...`) and `BatchVoiceReviewDialog` (`Customer transactions`, `2 entries detected`). Candidates stay visually neutral until selected (no green pre-highlight/suggestion), and the resolved state shows the full `/party/:id` or `/customers` result from the top.
- **QR payment reminders (`HomeRemindersSection`)**: Animates partial and full balance voice requests into `Payment reminder`, including an editable `Amount in QR` input that updates the live UPI QR code generated via `generateUpiQrDataUrl`.
- **Daily overview (`HomeDashboardSection`)**: Renders summary cards eagerly and **lazy-loads only the Recharts chart** (`HomeDashboardChart` via `React.lazy` + `Suspense`) so the initial bundle stays lean while supporting Light/Dark mode and `7d`/`14d`/`30d` + `Customers`/`Suppliers` toggles.
- **History (`HomeHistorySection`)**: Mirrors `HistoryPage` and `TransactionEntryRow`, always slicing each tab (`All`, `Customers`, `Suppliers`) to 5 rows so switching tabs never causes vertical layout jump.

## 4. Motion, Steadiness, Navigation & Accessibility

- **Zero layout jitter**: Animated stages use fixed heights and fixed-height top/bottom slots so transitions never shift surrounding content.
- **Natural pacing & off-screen pause**:
  - Transcript words appear one by one while recording; during `Analyzing`, the `Listening` badge hides and the spoken phrase stays steady until the result opens.
  - `useInView` (`IntersectionObserver`) automatically pauses off-screen animated demos to save battery and keep animations fresh when scrolled into view.
  - `prefers-reduced-motion: reduce` defaults auto-playing demos to paused on a readable state.
- **Keyboard & touch accessibility**:
  - `useSpacebarToggle` binds `Space` to Play/Pause **only for the most visible `[data-space-demo]` section** in the viewport (outside inputs, textareas, selects, buttons, links, or tabs), paired with a `<kbd>Space</kbd>` hint on `sm:` and larger screens.
  - Interactive demo buttons and tabs blur on pointer click (`if (event.detail > 0) event.currentTarget.blur()`) so mouse/touch users can immediately press `Space`, while keyboard `Tab` users retain visible focus rings and standard `Space`/`Enter` activation.
  - `DemoVoiceNotePill` is an interactive `<button>` that plays a 3-second visual waveform sweep on tap.
- **Sticky header & smooth navigation**:
  - Desktop (`md:flex`) shows icon + label anchor links with scroll-spy active highlighting; `html` uses `scroll-behavior: smooth` inside `@media (prefers-reduced-motion: no-preference)`.
  - Mobile (`md:hidden`) uses a single-column icon drawer with active states, `Escape`-to-close, and a full-width `Start your free katha` CTA.

## 5. Proportions & Mobile-First Layout

- **Consistent demo width**: Two-column app UI demo stages are constrained to `max-w-lg` with balanced `lg:col-span-6` grids so every demo matches the width of a single party UI column in `At a glance`.
- **Edge-to-edge mobile stages**: Outer `bg-muted/35` shells bleed edge-to-edge on `< 640px` (`-mx-4 rounded-none px-4 sm:mx-0 sm:rounded-2xl`) so inner cards are not compressed by double horizontal padding on `360px` phones.
- **Touch targets & button heights**: Interactive controls provide `>= 44px` touch height on mobile (`min-h-11` / `h-12`), and Play/Pause buttons match the tablist height (`h-12 sm:h-10`) with concise `Play` / `Pause` labels.
- **Shared primitives**: Reusable demo controls (`DemoPlayPauseButton`, `DemoSpokenPhrase`, `DemoVoiceNotePill`, `DemoVoiceButton`) live in `src/components/home-demo-primitives.tsx` to avoid duplicated markup.
