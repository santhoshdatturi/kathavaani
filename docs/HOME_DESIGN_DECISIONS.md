# Home Page Design Decisions

Design principles, wording, visual conventions, and interaction rules established during the implementation of the Khatha Vaani home page.

## 1. Audience, Voice & Wording

- **Shopkeeper-first English only**: Write in plain, everyday language for store owners and merchants. Never explain internal architecture, AI models, databases, or developer concepts. All website UI stays in English — multilingual support is simply what the AI understands when the merchant speaks, never a language-switcher or multi-language UI section.
- **Core promise first**: Lead with `"Track credit easily, given or taken."` and `"Speak • Glance • Approve"`. Make it immediately clear that Khatha Vaani tracks both **customer credit** (money to collect) and **supplier payables** (stock credit owed).
- **Short, scannable copy**: Keep descriptions to 1–2 concise lines and bullet points to single-line phrases. Avoid long paragraphs, marketing fluff, or generic SaaS buzzwords.
- **Punctuation & UI copy**:
  - Avoid em-dashes (`—`), semicolons (`;`), colons (`:`) in UI labels, and `...` in loading states (use an animated spinner + plain text such as `Analyzing` or `Saving`).
  - Strictly no emojis; use `lucide-react` icons.

## 2. Theme Tokens & Visual Style

- **Strict theme tokens**: Use only the semantic CSS variables from `src/index.css` (`bg-background`, `text-foreground`, `bg-card`, `text-card-foreground`, `bg-muted`, `text-muted-foreground`, `text-primary`, `bg-primary`, `text-destructive`, `bg-destructive`, `border-border`). Never hardcode raw hex colors or decorative purple/pink gradients.
- **Anti-stacking card discipline**: Do not nest bordered cards inside bordered cards. Interactive stages use a flat, borderless surface (`bg-muted/35 rounded-2xl`) or sit directly on `bg-background`, so the actual app UI cards (`border border-border bg-card`) stand out cleanly without visual clutter.
- **Typography**:
  - Use `font-sans` (`Figtree Variable`) across UI previews, party cards, timestamps, and numbers (`tabular-nums`).
  - Avoid `font-mono` inside interactive app preview cards and transaction rows. Reserve `font-mono` strictly for subtle section eyebrows (`tracking-widest uppercase`) when appropriate.
- **Brand watermark**: A subtle, tilted `BrandLogo` (`opacity-[0.07] dark:opacity-[0.06] -rotate-12`) anchored cleanly in the bottom-right of the hero section adds brand identity without competing with foreground content.

## 3. UI Resemblance to the Real App

- **Mirror real components**: Every interactive preview must look and behave like the actual Khatha Vaani app rather than abstract illustrations or generic mockups:
  - **Voice capture**: Matches `FloatingVoiceButton` (idle `bg-primary` mic button, recording pill with pulsing `bg-destructive` dot, `0:00` timer, live waveform bars, `Stop` and `X` buttons, and the `Analyzing` pill).
  - **Transaction modal**: Matches `TransactionFormDialog` (party avatar with direction badge, `Add credit` / `Add credit owed`, `Amount in rupees *`, playable audio note row, `Cancel`, and `Save entry`).
  - **Party ledger & transactions**: Matches `/party/:id` (`PartyDetailPage`) with real portrait and shop photos (never initials-only letter circles), `Current balance` / `Amount owed` formatted via `formatINR`, divided transaction rows with direction badges, **formatted `en-IN` date above the optional note**, inline `VoiceNotePlayer`-style audio pill, and `Bal ₹...`. For suppliers, mix shop/storefront photos with person portraits.
  - **Reminders & UPI QR**: Matches `PaymentReminderDialog` with tone selection, WhatsApp/SMS preview, and a real QR code generated via `generateUpiQrDataUrl`.

## 4. Motion, Steadiness & Accessibility

- **Zero layout jitter**: Interactive stages use fixed heights (`h-[450px] sm:h-[460px]`) and fixed-height top/bottom slots so content transitions never shift surrounding elements.
- **Natural pacing**: Transcript words appear one by one while recording. When switching to `Analyzing`, the `Listening` badge stops and the spoken phrase remains steady until the result modal opens.
- **Keyboard accessibility**:
  - Global `Space` toggles Play/Pause anywhere on the home page outside inputs, textareas, selects, buttons, links, or tabs, with a subtle `<kbd>Space</kbd>` hint visible on `sm:` and larger screens.
  - Interactive demo buttons and tabs blur on pointer click (`if (event.detail > 0) event.currentTarget.blur()`) so mouse/touch users can immediately press `Space` to play/pause, while keyboard `Tab` users retain visible focus rings and standard `Space`/`Enter` activation.
  - Respect `prefers-reduced-motion: reduce` by defaulting auto-playing demos to paused on a clear, readable state.

## 5. Mobile-First Layout & Touch Targets

- Style base classes for `<640px` screens first (`min-h-11` / `h-10`+ touch targets on buttons and tabs, `min-w-0` on flex/grid children, zero horizontal overflow on `360px` viewports), then refine spacing at `sm:` / `lg:`.
