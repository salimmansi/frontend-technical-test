# leboncoin messaging: frontend technical test

A responsive messaging inbox: list conversations, read them, send messages and start new ones. Built to stay usable when the server misbehaves.

The original brief is in [docs/EXERCISE.md](docs/EXERCISE.md).

| Desktop | Mobile | Server down |
|---|---|---|
| ![Desktop](docs/screenshots/desktop-conversation.png) | ![Mobile](docs/screenshots/mobile-conversation.png) | ![Server down](docs/screenshots/server-down.png) |

---

## Run it

Requires Node 22 (`.nvmrc`). Google Chrome is needed only for the end-to-end tests.

```bash
npm ci
npm run start-server   # mock API on http://localhost:3005
npm run dev            # app on http://localhost:3000
```

The logged-in user is user 1 ("Thibaut"). The API URL can be changed with `NEXT_PUBLIC_API_URL` (see `.env.example`).

**Simulate a shaky server:**

```bash
FAILURE_RATE=0.3 npm run start-server   # ~30% of requests answer 503
LATENCY_MS=1500  npm run start-server   # every request takes 1.5 s
```

---

## Tests

| Command | What it does |
|---|---|
| `npm test` | 190 unit and component tests (Jest + Testing Library + jest-axe) |
| `npm run test:coverage` | Same, with coverage. Fails under 90% statements / 85% branches / 90% functions / 90% lines |
| `npm run test:e2e` | 11 end-to-end tests (Playwright, desktop + mobile). Builds the app and starts its own isolated API: nothing else needs to run |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |

CI (GitHub Actions) runs lint, type check, unit tests with coverage, the production build, then the end-to-end tests on every push and pull request.

### Manual checks

With `npm run start-server` and `npm run dev` running:

1. **List:** conversations are sorted most recent first and show the other person's name.
2. **Conversation:** open one. Messages are grouped by day, yours on the right.
3. **Send:** type a message and press Enter. It appears instantly. Shift+Enter adds a new line.
4. **Mobile:** narrow the window under 768px. You see one screen at a time, with a back button.
5. **New conversation:** click "Nouvelle", pick Camille or Karim. A user you already talk to opens the existing conversation instead.
6. **Server down:** stop the API and reload. You get a friendly error and an automatic retry countdown. Restart the API: the app recovers.
7. **Failed send:** stop the API and send a message. It shows "Échec de l'envoi" with Retry / Delete.
8. **Offline:** set DevTools to Offline. A banner appears, and everything refreshes when you go back online.
9. **Access:** open `/conversations/999` or `/conversations/abc`. It shows "Conversation introuvable".
10. **Theme:** the button in the header cycles automatic → light → dark. The choice persists after a reload.

---

## What was built

**Required**
- Conversation list, conversation view, sending messages.
- Responsive layout: split view on desktop, one screen at a time on mobile.

**Bonus 1: new conversations**
- Dialog with a searchable user list. No duplicate conversations.

**Bonus 2: unstable servers**
- Friendly error messages ("It's not you, it's me 🙂"), automatic retries with a countdown (5 s, 15 s, 30 s, with random jitter), and a manual retry button.
- Data already on screen is never replaced by an error. A message that fails to send is never lost.
- Offline banner, automatic refresh on reconnect, "unstable connection" warning, error boundary, custom 404 and 500 pages.

**Safety guards**
- All network calls go through one client ([src/api/client.ts](src/api/client.ts)): 8 s timeout, cancellation, retries for GET only (never for POST, to avoid duplicates), runtime validation of every response.
- Messages are trimmed, cleaned of control characters, and limited to 1000 characters. Messages are rendered as text, so HTML in a message can't run (no XSS).
- URL ids are parsed strictly, and only the logged-in user's conversations can be opened (a client-side guard: real authorization belongs to the API).
- Next.js upgraded to 15.5.31 to remove critical and high security advisories.

**Extras**
- Accessibility: Lighthouse 100, axe audits in the tests, full keyboard support, WCAG AA contrast checked by a test.
- Performance: Lighthouse 99–100, small bundle, lazy-loaded dialog, memoized rows, polling paused on hidden tabs.
- Dark and light theme that follows the system, with no flash on load.

**Mock API fixes:** the API didn't store `conversationId`/`authorId` on new messages, new conversations never appeared in the list, and `GET /user/:id` returned an array. The client and the server middleware were adjusted, and two users without conversations were added for the bonus 1 demo.

---

## Next steps

Real authentication, idempotency keys on POST, WebSocket instead of polling, API pagination, server-side user search, error monitoring, i18n.
