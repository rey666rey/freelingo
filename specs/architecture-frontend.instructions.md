---
description: "Current Next.js frontend architecture, route boundaries, backend integration, state ownership, i18n, and visual conventions."
applyTo: "frontend/**, messages/**"
---

# Frontend Architecture

## Runtime dependencies

The frontend uses Next.js 16.4.6 and Node.js 24 LTS. Production images use standalone output,
and the committed lockfile pins the tested dependency graph.

## Role and boundaries

The frontend is a Next.js App Router application responsible for presentation, navigation, browser
media capture/playback, local interaction state, and backend integration. It does not own business
authorization or call external LLM, TTS, STT, Stripe, or email providers directly.

Route-group names organize layouts but do not determine authorization. Middleware performs
refresh-cookie navigation checks for an explicit protected-route list; backend dependencies remain
authoritative.

## Layout

```text
frontend/src/
├── app/          # App Router pages, layouts, and backend proxy handlers
├── components/   # shared presentation and interaction components
├── data/         # typed API clients for backend-owned learning resources
├── hooks/        # shared React hooks
├── i18n/         # next-intl request locale resolution
├── lib/          # API, media, mapping, language, and domain helpers
├── store/        # shared Zustand state
└── types/        # cross-feature frontend API types
```

UI translation catalogs live in the repository-root `messages/` directory.

## Route families

- `(auth)`: login, registration, onboarding, account recovery/verification, and billing-return pages
  under a shared layout. Onboarding and billing returns are included in middleware's protected list.
- `(app)`: authenticated shell and learning, resources, account, community, and administration pages.
- `(legal)`: terms and privacy pages with a minimal public layout.
- `api/`: Next.js handlers that proxy chat SSE, TTS, and STT to the backend.

Nested pages such as level test, vocabulary management, language settings, and memory settings belong
to their parent domains. Their detailed behavior lives in the corresponding domain specs rather than
an exhaustive route inventory here.

## Backend access

`apiFetch` adds the in-memory bearer token, participates in global loading state, and retries a 401
through one serialized refresh only when the original request had an access token. Failed refresh
clears auth state and routes to login.

Ordinary JSON APIs are called directly against the configured backend URL. The chat handler preserves
SSE JSON frames. TTS and STT handlers proxy authenticated binary/multipart traffic and propagate
cancellation where supported.

WebSocket voice conversation connects from the browser to `/ws/conversation`; production routing must
forward `/ws/*` to the backend.

## Canonical learning data

Curriculum, grammar, vocabulary, phrasebook, and assessment datasets are backend-owned resources.
Frontend `data/` modules expose types and authenticated API access; they do not contain per-language
canonical datasets.

Learned-language strings are rendered through `TargetLanguageText` so script-specific font, spacing,
direction, and optional reading behavior remain centralized.

## State ownership

Zustand stores shared cross-route state:

- `auth`: access token and current mapped user.
- `config`: public runtime presentation flags and dashboard announcement.
- `freemium`: cached quota and trial status.
- `language`: active language, user languages, available codes, and language mutations.
- `loading`: request counter and loading-bar completion state.
- `progress`: shared lesson, unit, and level-test progress state.
- `theme`: persisted `system`, `dark`, or `light` preference under `fl-theme`.

Screen-specific forms, async state, playback, selections, and modal state remain local React state.
Do not promote local state into a global store without a cross-route requirement.

Pages with a slow enrichment or generation request should render from already available persisted
data when that data is sufficient for interaction. In particular, My Plan renders its roadmap from
the current plan, curriculum, persisted lessons, and pending lessons while `/today` refreshes the next
generated lesson in the background.

## Authenticated shell

The app layout resolves the session, loads the current profile, enforces onboarding completion,
provides desktop/mobile navigation, initializes language/config state, and owns global notices,
loading, theme, Settings, logout, and admin navigation. Learner-facing FAQ, community Feedback, and
Contact controls are dormant: their implementation remains in the repository, but they are absent
from desktop/mobile navigation and `/faq` plus `/feedback` redirect to Dashboard.

Frontend route guards and visibility flags do not grant access. Any protected action must still rely on
backend authorization.

## Visual system

- Use neutral white/gray/graphite surfaces, `fl-*` semantic tokens, functional status colors, and
  monochrome controls. The shadcn tokens reference the same theme system.
- Primary controls use paired `primary-hover` and `primary-hover-foreground` tokens for hover and
  active states in both themes. Do not override an interactive background without checking its text.
- Shared radii derive from the 10px base radius. Cards use the semantic border color; focus rings
  use the theme ring token. Shared buttons and scroll reveals respect reduced motion.
- Do not introduce dot grids or hero gradients.
- Use Geist Sans through `font-sans` for interface and Latin learned-language text.
- Use Geist Mono through `font-code` for branding, version labels, and technical text.
- Preserve CJK font configuration and readable learned-language sizing through
  `TargetLanguageText`.
- Reuse established shadcn/ui primitives and domain components before introducing a new abstraction.
- Preserve responsive desktop/mobile navigation and page behavior.
- The authenticated navigation uses section icons and rounded active items, with `aria-current` on
  active route links. Dashboard uses independent statistic and content cards, and navigation CTAs
  are links rather than buttons nested inside links.
- Vocabulary practice opens from the index or detail page through `?practice=1` on the set detail
  route. It uses the set's Russian translations or definitions and the existing audio player. The flashcard view handles
  flipping and keyboard navigation in the client. Local storage retains word results per user,
  learned language, and plan.
- Desktop and mobile primary navigation include My Dictionary and Vocabulary. Middleware sends
  bookmarked standalone Chat, Listening, Reading, and Conversation routes to Dashboard.
- Plan and lesson surfaces use the same neutral card and primary-action palette. Resource ownership,
  action availability, target-language rendering, and learning state remain independent of styling.
- `LessonVideoPlayer` requests a file-scoped playback grant when the learner selects a protected
  Empower video. It assigns the same-origin playback URL to the native player for Range requests.
  Existing local video URLs and the lesson image, audio and caption loading paths remain supported.
- Individual and grouped lesson exercises use `ExerciseAnswerReview` for graded mistakes. The
  comparison shows closed-format answers. The collapsible Lingu panel keeps the transcript and
  draft in local component state, with a scrollable message area and composer below. Assistant
  replies render paragraph breaks, bold text, inline code and quoted examples as escaped text.
- Practice, reference libraries, chat, account flows, public pages, billing, and administration share
  rounded panels, rounded controls and tags, readable sentence-case labels, and visible focus rings.
  Primary actions pair foreground and background changes; nested button labels inherit their color.
- Flashcards are temporarily hidden from navigation, Dashboard actions, vocabulary saving, the tour,
  and public feature promotion. `lib/features.ts` disables the word-saving tooltip and redirects
  flashcard routes to Dashboard. Existing flashcard pages, backend operations, and saved data remain
  available for future repair; this presentation switch is not an authorization boundary.

## Internationalization

`next-intl` resolves request locale from middleware-provided state. Supported UI locales are declared
in `lib/locales.ts`; target-language metadata is separate from UI locale. Missing translation catalogs
fall back to English according to the platform contract.

Locale selection, profile persistence, and cookies are coordinated by Settings and middleware. A
target-language switch must not mutate UI locale or global account preferences.

## Streaming and media

Chat consumes JSON SSE events and must handle response reset before appending subsequent content.
Voice conversation owns microphone/VAD and playback lifecycle with cancellation and late-callback
guards. Resource audio components fetch authenticated blobs and release object URLs on replacement or
unmount.

Detailed behavior belongs to `platform.instructions.md`, `speech-services.instructions.md`, and
`voice-conversation.instructions.md`.

## TypeScript conventions

- No semicolons, single quotes, two-space indentation, and ES5 trailing commas.
- ESLint, TypeScript, and Prettier with the Tailwind plugin define validation/formatting.
- Prefer existing types and API mapping helpers over duplicating backend response shapes.
- Keep access checks in the backend even when the UI disables or hides a control.

## Related specifications

- `architecture.instructions.md`: system-wide boundaries.
- `platform.instructions.md`: shell, auth, onboarding, dashboard, and chat.
- `learning-resources.instructions.md`: backend-owned resource contracts.
- `multi-language.instructions.md`: language state and switching.
- Domain specs: detailed page and interaction behavior.
- `testing.instructions.md`: frontend validation and mocking conventions.
