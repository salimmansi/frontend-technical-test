# leboncoin messaging: frontend technical test

A responsive messaging interface: list your conversations, read them, send messages and start new conversations. It's built to stay usable when the network or the servers misbehave.

> The original exercise statement is in [docs/EXERCISE.md](docs/EXERCISE.md).

| Desktop (split view) | Mobile |
|---|---|
| ![Desktop conversation](docs/screenshots/desktop-conversation.png) | ![Mobile list](docs/screenshots/mobile-list.png) ![Mobile conversation](docs/screenshots/mobile-conversation.png) |

| New conversation (bonus 1) | Server down (bonus 2) | Message that failed to send |
|---|---|---|
| ![Dialog](docs/screenshots/new-conversation-dialog.png) | ![Server down](docs/screenshots/server-down.png) | ![Failed message](docs/screenshots/failed-message.png) |


---

## Contents

1. [Getting started](#getting-started)
2. [Features](#features)
3. [Architecture](#architecture)
4. [Key decisions and trade-offs](#key-decisions-and-trade-offs)
5. [What I found in the mock API](#what-i-found-in-the-mock-api)
6. [Safety guards](#safety-guards)
7. [Resilience (bonus 2)](#resilience-bonus-2)
8. [Accessibility](#accessibility)
9. [Performance](#performance)
10. [Tests and CI](#tests-and-ci)
11. [What I would do next](#what-i-would-do-next)

---

## Getting started

Requires Node 22 (see `.nvmrc`) and Google Chrome (only for the end-to-end tests).

```bash
npm ci
npm run start-server   # mock API on http://localhost:3005
npm run dev            # app on http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm test` | Unit and component tests (Jest + Testing Library) |
| `npm run test:coverage` | Same, with coverage and minimum thresholds |
| `npm run test:e2e` | End-to-end tests (Playwright). Builds the app and starts its own isolated API; nothing else needs to be running |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |

### Demo: a shaky server

The mock API can simulate failures and slowness, to show how the app handles them:

```bash
FAILURE_RATE=0.3 npm run start-server   # ~30% of requests answer 503
LATENCY_MS=1500  npm run start-server   # every request takes 1.5s
```

The logged-in user is still `getLoggedUserId()` (user 1, "Thibaut"). The API URL can be changed with `NEXT_PUBLIC_API_URL` (see `.env.example`).

---

## Features

**Required**
- Conversation list, most recent first. Each row shows the *other* participant, whether the logged-in user is the sender or the recipient.
- Conversation view: messages grouped by day, mine on the right and theirs on the left (as in the sketches).
- Sending messages: Enter sends, Shift+Enter adds a new line. The message appears instantly (optimistic UI).
- Responsive layout:
  - **desktop:** split view (list and conversation side by side)
  - **mobile:** one screen at a time, with a back button

**Bonus 1: new conversations**
- A "Nouvelle" button opens a dialog with a searchable user list.
- A user you already talk to is marked "Conversation existante" and opens that conversation: no duplicates.

**Bonus 2: unstable servers**
- Friendly error messages ("It's not you, it's me 🙂"), automatic retries with a countdown, an offline banner, and automatic refresh when the connection comes back.
- Data already on screen is never replaced by an error, and a message is never lost.

**Extras**
- Accessibility: Lighthouse 100, automated axe audits, full keyboard support.
- Performance: Lighthouse 99–100.
- 134 unit and component tests, 10 end-to-end tests, and a CI pipeline.

---

## Architecture

Next.js 15 (pages router, kept from the starter), React 19, TypeScript, CSS Modules. No UI or data library: everything is small and explainable.

```
src/
├── api/                  # The only code that talks to the network
│   ├── client.ts         #   fetch wrapper: timeout, cancel, retry, validation, ApiError
│   ├── validators.ts     #   runtime type guards for API responses
│   └── conversations.ts · messages.ts · users.ts   # one typed function per endpoint
├── context/
│   └── ConversationsContext.tsx   # conversation list shared by the whole app
├── hooks/
│   ├── useMessages.ts    # load, poll, optimistic send / retry / discard
│   ├── useAutoRetry.ts   # countdown + backoff + jitter after a failure
│   ├── useOnlineStatus.ts· useUsers.ts
├── components/
│   ├── InboxLayout/      # split view / single pane, persistent across pages
│   ├── ConversationList/ · Conversation/ (header, list, bubble, composer)
│   ├── NewConversationDialog/ · ErrorState/ · OfflineBanner/ · ErrorBoundary/ …
├── pages/
│   ├── index.tsx                  # "/"  (list + "select a conversation")
│   ├── conversations/[id].tsx     # "/conversations/:id"
│   └── 404.tsx · 500.tsx · _app.tsx
├── utils/                # pure functions: dates, validation, id parsing, error texts
└── server/               # mock API (json-server) + middlewares
e2e/                      # Playwright tests + isolated test API
```

**Data flow**

```
component ──> hook / context ──> src/api/<endpoint>.ts ──> client.request() ──> fetch
                  │                                               │
                  └── UI state (loading / success / error) <──────┘  typed data or ApiError
```

- **Components never call `fetch`.** All network rules (timeout, retry, validation) live in one place, and components only deal with three states: loading, success and error.
- **The conversation list lives in a context** mounted in `_app`, and **the layout persists between pages** (the Next.js `getLayout` pattern). Clicking another conversation doesn't reload the sidebar.
- **Each conversation has its own state** (`useMessages`), reset with `key={id}`, so a draft or an error never leaks from one conversation to another.

---

## Key decisions and trade-offs

| Decision | Why | Trade-off / alternative |
|---|---|---|
| **Own hooks instead of TanStack Query / SWR** | The data needs are small (3 resources), and writing it shows the mechanics: cancellation, retries, optimistic updates. | In a real product with more screens I'd use TanStack Query: cache, deduplication, devtools. The `api/` layer would stay the same. |
| **Client-side rendering of the data** | It's a private, per-user, real-time inbox: there's nothing to index and the data changes all the time. The page shell is static (fast to serve and cache). | SSR would show data at first paint but needs authentication on the server; not worth it here. |
| **Polling every 10s (paused when the tab is hidden)** | The mock API has no push channel. | In production: WebSocket or Server-Sent Events. Polling only refreshes the open conversation, and a poll with no new messages doesn't re-render anything. |
| **Optimistic sending** | Messaging must feel instant. The message shows "Envoi…", then its time, or "Échec" with Retry / Delete. | Needs care to avoid duplicates. Sending is *never* retried automatically, only by the user. |
| **Native `<dialog>`** | Focus trap, Escape key, backdrop and an inert background come from the browser, with no library. | Supported by all current browsers. |
| **Render the last 50 messages, "show earlier" button** | Keeps long conversations fast without a virtualization library. | The real fix is cursor pagination in the API (it has none). |
| **CSS Modules + design tokens (CSS variables)** | Zero runtime cost, already set up in the starter. Every color is a token, and every contrast ratio was checked. | A design system would provide the tokens in a real project. |
| **French UI** | leboncoin's audience. `lang="fr"`, with French date formats via `Intl`. | Strings are not extracted (see next steps: i18n). |

---

## What I found in the mock API

I tested the API by hand before coding. It doesn't behave exactly like the swagger:

1. **`POST /messages/:id` doesn't store `conversationId` / `authorId`.** It saves the body as-is, so the message would never appear in the conversation. → The client sends the full message.
2. **`POST /conversations/:id` doesn't store nicknames or `senderId`**, and **new conversations never appeared** in `GET /conversations/:id`. The middleware loaded `db.json` once with `require` (which caches it). → The client sends the full conversation, and the middleware now reads the file on each request.
3. **`GET /user/:id` returns an array**, not an object. → It's unwrapped in `api/users.ts`.
4. **Timestamps are numbers in seconds** (the swagger says `string` for messages). → Converted in one place only (`utils/formatDate.ts`).
5. **Seed data:** user 1 already had a conversation with every other user, so "new conversation" couldn't be demoed. → Two users without conversations were added (Camille, Karim).

The server also got a `chaos` middleware (`FAILURE_RATE`, `LATENCY_MS`) to reproduce failures on demand.

---

## Safety guards

*"As your application can be used by millions of users, make sure to provide some robust safety guards."*

**Network (`src/api/client.ts`)**
- **Timeout** (8s) on every request: a hanging server never freezes the UI.
- **Cancellation** (`AbortController`): leaving a screen cancels its requests, so an old answer can never overwrite a newer one.
- **Retries only for idempotent requests** (GET, on 5xx / network / timeout), with exponential backoff. **POST is never retried automatically**, which would risk duplicate messages.
- **Runtime validation** of every response (type guards). Unexpected data becomes a clear error instead of a crash deep in a component.
- **Ids are checked** before being put in a URL (positive integers only, `encodeURIComponent`).

**Load protection (millions of users)**
- Automatic retries use growing delays (5s, 15s, 30s), **random jitter (±20%)** and stop after 3 attempts. Thousands of clients that failed at the same moment won't all hit the recovering server at the same second (the "thundering herd" problem).
- Polling pauses when the tab is hidden.

**User input**
- Messages are trimmed, invisible control characters are removed, and empty or overly long messages (over 1000 characters) are rejected with a counter and an explanation.
- **XSS:** messages are rendered as text by React. `dangerouslySetInnerHTML` is used only once, for the static theme script in `_document.tsx` (built at compile time, no user data). This is tested at unit and end-to-end level with `<img onerror>`.
- Double submits are blocked (message input cleared synchronously; ref guard when creating a conversation).

**Access**
- URL parameters are parsed strictly (`/conversations/abc`, `-1` and `1e3` are rejected).
- A conversation can only be opened if it belongs to the logged-in user. Typing another id shows "Conversation introuvable" (not found), and its messages are never requested.
  ⚠️ This is a client-side guard for the user experience. **Real authorization must be enforced by the API.**

**Dependencies**
- Next.js upgraded from 15.2.2 to **15.5.31** and `sharp` to 0.35: this removed every critical and high advisory reported by `npm audit` for production dependencies (including remote code execution in the image optimizer).
- One remaining advisory, `postcss` bundled inside Next, is build-time only. Fixing it requires Next 16.

---

## Resilience (bonus 2)

| Situation | What the user sees |
|---|---|
| The list or messages can't load | A friendly message adapted to the cause: *"Nos serveurs font une petite pause. It's not you, it's me 🙂"*, *"Connexion impossible"* or *"Le serveur met trop de temps à répondre"*. Plus an automatic retry with a countdown and a "Réessayer maintenant" (retry now) button. |
| A refresh fails but data is on screen | The data stays, with a discreet "Liste peut-être pas à jour" (list may be out of date) bar. **Data is never replaced by an error.** |
| Polling fails 3 times in a row | A banner: "Connexion instable" (unstable connection). Messages stay on screen. |
| A message fails to send | It stays in the conversation, marked "Échec de l'envoi", with *Réessayer* (retry) / *Supprimer* (delete). It's kept even when the list refreshes. |
| The browser goes offline | A banner "Vous êtes hors ligne" (you are offline). Everything refreshes automatically when the connection returns. |
| A bug crashes a component | An error boundary shows "Oups…" with a reload button instead of a blank page. |
| Unknown page / server error | Custom 404 and 500 pages. |

---

## Accessibility

- **Lighthouse accessibility: 100** on every page, mobile and desktop.
- **Automated axe audits** in the test suite (home page, conversation, dialog, error states). A regression fails the tests.
- **Semantic structure:**
  - Landmarks (`nav`, `main`), headings, and lists.
  - `aria-current` on the open conversation, and `role="log"` on messages, so new ones are announced.
  - `role="alert"` and `role="status"` for errors and loading states.
- **Keyboard:**
  - Skip link, visible focus ring (`:focus-visible`).
  - The dialog traps focus and returns it to the button when closed.
  - Enter / Shift+Enter in the composer, with IME composition respected (keyboards for Japanese, Chinese…).
- **Contrast:** every color pair was measured against WCAG AA. For example, white on blue bubbles is 4.94:1, and button hover went from 3.48 to 6.64:1 after the fix.
- **Screen readers:**
  - "Vous :" (you) is prefixed to your own messages.
  - The English sentence has `lang="en"`, so it's pronounced correctly.
  - The countdown is kept out of live regions, so it isn't announced every second.
- **Touch targets** are at least 44px, and the input font is 16px or more (no iOS zoom). `prefers-reduced-motion` is respected.

---

## Performance

| Lighthouse (production build) | Performance | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| `/` mobile | 99 | 100 | 100 | 100 |
| `/` desktop | 100 | 100 | 100 | 100 |
| `/conversations/1` mobile | 99 | 100 | 100 | 100 |
| `/conversations/1` desktop | 100 | 100 | 100 | 100 |

CLS 0, TBT 0 ms, LCP 0.5s (desktop) / 2.2s (simulated slow mobile).

- **Small bundle:** no UI or data libraries, system fonts, and around 100 kB of shared JavaScript (mostly React and Next).
- **Code splitting:** the new conversation dialog is loaded only when needed (`next/dynamic`). It's prefetched on hover or focus, so the click still feels instant.
- **Fewer re-renders:**
  - Rows and bubbles are memoized, and the callbacks passed to them keep the same identity. A test checks this: a bug made every bubble re-render on each new message.
  - A poll that brings nothing new keeps the same array, so React skips rendering.
- **Long conversations:** only the last 50 messages are rendered, and the scroll position is kept when older ones are revealed.
- **Static pages** (prerendered shell), `next/image` for the logo, and a layout that persists between pages.

---

## Tests and CI

| Level | Tools | What |
|---|---|---|
| Unit | Jest | API client (timeout, retries, cancellation, validation), endpoints against a fake `fetch`, date / validation / id helpers, hooks (`useMessages`, `useAutoRetry`) with fake timers |
| Component | Testing Library + user-event | List, conversation, composer, bubbles, dialog, error states, offline banner, error boundary, pages. Queried by role and label, like a user (or a screen reader) would |
| Accessibility | jest-axe | No violations on the main screens |
| End-to-end | Playwright (installed Chrome) | Send, create, no duplicates, server down then recovery, failed send then retry, offline, keyboard only, URL access, XSS. Desktop + mobile |

- **134 unit/component tests** and **10 end-to-end tests** (stable: 30/30 when run 3× in a row).
- **Coverage measured on all source files:** about 98% of lines, 90% of branches. **CI fails under 90/85/90/90** (statements/branches/functions/lines).
- **The end-to-end tests are isolated:**
  - They use a temporary copy of the database, reset before each test (`/__reset`), so the seed is never modified.
  - They have their own ports and build folder, so they never conflict with a running `npm run dev`.
  - Server failures are simulated by intercepting requests, so the tests are deterministic.
- **CI (GitHub Actions):** lint, type check, unit tests with coverage and the production build, then the end-to-end tests. It runs on every push and pull request, and reports are uploaded when it fails.

---

## What I would do next

- **API:** cursor pagination for messages and conversations, a last-message preview in the list, an endpoint to update `lastMessageTimestamp` server-side, and idempotency keys on POST so sends can be retried safely.
- **Real time:** WebSocket or Server-Sent Events instead of polling. Read receipts and a typing indicator.
- **Authentication:** a real session (httpOnly cookie) with authorization checked by the API on every request. Then `noindex` on private pages, and possibly SSR of the first screen.
- **Scale:** server-side user search with debounce in the new conversation dialog, TanStack Query for caching and deduplication, and list virtualization if needed.
- **Observability:** send `ErrorBoundary` and API errors to a monitoring tool (Sentry, Datadog), and add a web-vitals report.
- **Product:** unread state, message deletion (the API supports it), drafts kept per conversation, and i18n (extracted strings).
- **Tooling:** Next 16 (also fixes the remaining `postcss` advisory), and migrate `next lint` to the ESLint CLI (deprecated in Next 15.5).
