# Khatha Vaani — Feature Roadmap (Frontend)

Implementation order: **Voice-First Vertical Slice**, built **one feature at a time**.

---

## Core Foundation (Implement First)

- [x] **1. User Preference & Onboarding Setup**
  - First-use onboarding screen asking the shopkeeper to choose a preferred response language (Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia, Assamese, Urdu, English).
  - Clear explanation that automatic speech recognition works for all supported languages and they can speak naturally.
  - Voice recording consent toggle during onboarding and editable later in Preferences (`/settings`).
  - Responsive sidebar + breadcrumb header shell, money-green theme tokens, Ledger + Sound Arcs logo/wordmark, `public/logo.ico`, and `bun run generate:logo`.

- [x] **2. Customer Profiles, Photos & Search UI**
  - Customer ledger home (`/`) with total customer dues, customer count, instant `<search>`, and mobile-first cards showing phone (or alias fallback), avatar, and directional balance indicators (green incoming `+`, red outgoing `-`, plain `₹0`).
  - Customer profile (`/customers/:customerId`) with current balance, aliases, edit modal, and archive confirmation.
  - Optional customer photo upload to S3 and presigned image rendering (`CustomerAvatar`).

- [x] **3. Manual Customer Transactions & Audio Note**
  - Record manual credit given and payment received entries from a customer's profile with `idempotency_key` duplicate prevention.
  - Optional recorded audio note (`useAudioRecorder`) uploaded to S3 on save and playable inline (`VoiceNotePlayer`) in transaction history.

- [x] **4. Voice-First Transactions & Disambiguation UI**
  - Floating voice mic button (`FloatingVoiceButton`) on both Home (`/`) and Customer profile (`/customers/:customerId`) with live recording timer, waveform bars, separate round cancel button, and `Analyzing` state.
  - Sends recorded audio directly to `POST /v1/voice` or `POST /v1/voice/{customerId}`, then opens `TransactionFormDialog` pre-filled with the extracted `type`, `amount`, customer profile picture, and the recorded audio in the voice player (uploaded to S3 only on save).
  - `CustomerDisambiguationDialog` on Home when multiple customers match, showing avatars, phone/aliases, and balances before opening the pre-filled transaction modal.

---

## Later Features (Implement After Core Vertical Slice)

- [x] **5. Supplier Credit & Separate Balances View**
  - Dedicated Suppliers page (`/suppliers`) and profile (`/suppliers/:supplierId`) keeping supplier payables clearly separated from customer dues.
  - Voice & manual entry for supplier credit ("I owe the rice supplier 2,000 rupees") from both the Suppliers section and Home voice mic.

- [x] **6. Voice Party Creation & Inline Form Voice Fill**
  - Saying `"Add customer ..."` or `"Add supplier ..."` on the floating mic opens `CustomerFormDialog` pre-filled with extracted name, phone, and nicknames/landmarks (without saving audio).
  - Clear `NewPartyIcon` badges (`UserPlus` for customers, `Truck` + `+` for suppliers) on create buttons and modal headers.
  - Circular footer mic button inside `CustomerFormDialog` (`POST /v1/voice/party`) with live waveform bars, cancel, and context-aware field updates, plus inline modal feedback (no background toasts behind open `<dialog>` modals).

- [x] **7. Voice Search & Cross-Party Account Enquiry**
  - Voice search via `FloatingVoiceButton` (`POST /v1/voice` actions `search_customer`, `search_supplier`, `search_party`) supporting explicit search/open commands and natural balance/account enquiries across customers and suppliers.
  - Automatically navigates directly to `/customers/:customerId` or `/suppliers/:supplierId` when a single match comes back.
  - When multiple matches are found across customers and/or suppliers, opens `CustomerDisambiguationDialog` (`mode="search"`) with `Customer` / `Supplier` badges so the shopkeeper can tap the intended account to open.

- [x] **8. UPI Payment Requests, QR Cards & Reminders**
  - Shop name and UPI ID configuration during onboarding and in Preferences (`/settings`) for branding payment requests.
  - Trigger payment reminders from customer profiles (`party-detail-page.tsx`) or by voice via `FloatingVoiceButton` / `VoiceWorkspaceActions` (single customer or filtered overdue lists).
  - `PaymentReminderDialog` with multi-customer switcher chips, editable QR request amount (`open`, `specified`, or full due balance), live `upi://pay` QR code generation (`buildUpiPaymentUri`, `generateUpiQrDataUrl`), shareable/downloadable branded PNG payment card (`renderPaymentCardPngBlob`), copyable localized reminder text, and one-tap WhatsApp launch (`buildWhatsAppLink`).

- [ ] **9. Recording Playback & Immutable Correction History**
  - Audio player on transaction detail to play back the original saved voice recording.
  - Correction flow that creates a linked adjustment/reversal entry while displaying the preserved original transaction history.

- [ ] **10. Live Streaming Transcription UI (Wispr Flow Upgrade)**
  - Real-time word-by-word live transcription display in noisy environments once Wispr Flow streaming STT is added.
