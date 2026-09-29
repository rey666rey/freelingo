# UI Kit Migration Plan

Status: pilot screens approved; remaining active routes styled locally and awaiting user review

Design reference: [Obra shadcn/ui Kit — Community Edition](https://www.figma.com/community/file/1514746685758799870/shadcn-ui-kit-community-edition)

## Goal

Modernize FreeLingo's interface around the Obra shadcn/ui design language while preserving the
application's learning flows, accessibility, and responsive behavior. The approved direction uses
neutral white/gray/graphite surfaces and monochrome controls in both themes.

The scope is the entire currently accessible website, not just the three pilot screens. Completion
requires route-by-route review of public, authenticated, legal, billing, and administrator pages,
including nested detail pages, shared dialogs, and empty/error/loading states.

The current local implementation extends the pilot styling to assessment, grammar, vocabulary,
phrasebook, reading, listening, text/voice chat, progress, account subpages, authentication,
onboarding, billing, public/legal pages, and administration. The user performs browser review and
provides revisions; implementation status does not imply completed visual acceptance or deployment.

Flashcards are a temporary exception: navigation, saving actions, introductory promotion, and direct
page access are hidden until the feature is repaired. The underlying implementation and saved data
remain intact. Flashcard redesign and functional repair are deferred.

The Figma kit is a design reference, not an installable frontend dependency. Production components
remain repository-owned React code built with the existing Next.js, Base UI, shadcn, and Tailwind CSS
stack.

## Migration rules

- Migrate incrementally; each phase must be independently deployable and reversible.
- Change presentation without rewriting backend contracts, authorization, learning logic, or saved
  user data.
- Preserve the `fl-*` semantic token layer instead of scattering raw kit colors through pages.
- Support dark and light themes, mobile and desktop layouts, keyboard navigation, visible focus,
  reduced motion, and all supported interface languages.
- Continue rendering learned-language content through `TargetLanguageText`.
- Reuse and adapt existing components before adding abstractions or dependencies.
- Follow the approved neutral pilot design while preserving FreeLingo's learning hierarchy and behavior.
- Pair foreground and background changes for hover and active controls in both themes.
- Keep dormant FAQ, learner Feedback, and Contact screens outside the redesign until they are restored
  to the product.
- Complete lint, type checking, relevant tests, visual review, and a production smoke check before
  closing each implementation phase.

## Phase 0 — Design baseline

Approved reference: Obra Community Edition 2.3.0, inspected in the saved Figma file
`K1mgWj2MeC5tIosTK8jSFY`. The approved deliverable is the interactive neutral Dashboard, My Plan,
and Lesson prototype, with desktop/mobile presentation and light/dark themes. It is an interpretation
of the kit's inspected variables, not an exact Figma component export.

The semantic mapping uses white/light and #0A0A0A/dark backgrounds; white/light and #262626/dark
cards; #E5E5E5/light and #404040/dark borders; #171717/light and #E5E5E5/dark primary controls.
Geist Sans remains the interface font and Geist Mono the technical/branding font. Functional success,
warning, and error colors remain distinct. Primary hover and active states must change both text and
background; this correction is part of the approved design.

1. Duplicate the Community Edition file in Figma and record the exact kit version used.
2. Map FreeLingo colors, typography, spacing, radii, borders, shadows, and interaction states to the
   kit's variables.
3. Design representative desktop and mobile frames for Dashboard, My Plan, and Lesson.
4. Define shared states for loading, empty content, errors, success, partial answers, disabled actions,
   paywalls, and destructive confirmation.

Completion criteria: the three pilot screens and token mapping are approved before production code is
changed.

## Phase 1 — Foundations

1. Update semantic CSS tokens and theme values without changing page structure.
2. Align typography, spacing, radius, border, shadow, focus, and motion primitives.
3. Standardize the shared Button, Input, Textarea, Select, Dialog, Card, Badge, Tabs, Tooltip, and
   loading components.
4. Add a temporary internal component-preview surface if it materially speeds up visual review; remove
   it or keep it development-only before deployment.

Completion criteria: shared primitives cover their existing states in both themes without regressions
in current pages.

## Phase 2 — Pilot learning flow

Local implementation covers the authenticated navigation, Dashboard card layout, Plan cards/drawer,
and Lesson panel/feedback/completion styling, including rounded lesson fields, vocabulary cards,
related grammar links, and plan tags. This phase remains open until both themes and responsive
layouts have been reviewed in an authenticated browser, including primary control hover contrast.

Follow-up before closing the pilot: inspect grammar explanation rendering; the current lesson can
interpret explanatory prose as speaker turns and repeat a passage. The renderer now limits speaker
rows to listening/conversation lessons and uses a source-sized speaker column. Native explanation
fragments are aligned to the source rows so translated prose cannot create an extra label row; keep
any remaining content generation issue separate from the palette migration.

Migrate these screens first:

1. Dashboard.
2. My Plan, including units, progress, Start/Resume/Review states, pending lessons, and level test.
3. Lesson, including explanations, audio, exercises, answer feedback, correction practice, and the
   completion screen.

This phase establishes the reusable page shell, section hierarchy, content cards, action placement,
and feedback patterns for the rest of the authenticated application.

Completion criteria: a learner can move from Dashboard to My Plan, complete a lesson, and return to
the plan on mobile and desktop with no behavioral change.

## Phase 3 — Core practice

Apply the approved patterns to:

- assessment and level tests;
- flashcards and vocabulary;
- grammar and phrasebook;
- standalone Reading and Listening;
- text chat and voice conversation;
- progress and XP views.

Audio, microphone, transcript, word-selection, answer-evaluation, and quota states require dedicated
manual checks in addition to component tests.

Completion criteria: all primary learning and practice flows use the new primitives consistently.

## Phase 4 — Account and supporting screens

Migrate Settings, language management, subscription/paywall surfaces, authentication, onboarding,
legal pages, and shared empty/error/loading screens. Update the public landing page only after the
authenticated product has stabilized. Update administration last so product-facing iteration does not
disrupt moderation and operations.

Route coverage includes:

- Public landing `/`, `/privacy`, and `/terms`.
- `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, and `/onboarding`.
- `/billing/success` and `/billing/canceled`.
- `/settings`, `/settings/languages`, and `/settings/memories`, including subscription surfaces.
- `/admin`, `/admin/users`, `/admin/users/[id]`, `/admin/system`, `/admin/feedback`, and `/admin/reviews`.

The learning phases also cover nested `/assessment/level-test`, `/flashcards/vocabulary`,
`/vocabulary/[setId]`, `/grammar/[slug]`, and `/lesson/[id]`, alongside their section entry pages.
Dormant `/faq` and `/feedback` continue redirecting; they are not reactivated by this migration.

Completion criteria: no active user-facing route relies on the legacy visual layer, except an
explicitly documented temporary exception.

## Phase 5 — Consolidation

1. Remove superseded styles and duplicate components only after their final consumer is migrated.
2. Confirm that no raw legacy colors or abandoned presentation utilities remain in active routes.
3. Recheck theme contrast, responsive layouts, keyboard use, reduced motion, and long translations.
4. Synchronize the architecture and affected domain specifications with the final component system.
5. Record the completed UI migration in `CHANGELOG.md` and follow `specs/version.md` if a release bump
   is warranted.

Completion criteria: the entire accessible website has one documented token system and one preferred
set of shared UI primitives. Every route must have reviewed layout, typography, controls, and relevant
states in both themes and at mobile/desktop widths; a palette-only update is not completion.

## Delivery sequence

Each phase should use its own small branch or focused series of commits:

1. Approve the relevant Figma frames and scope.
2. Implement the smallest coherent component/page group.
3. Review the diff and visual states before broad reuse.
4. Run the required validation.
5. Deploy and smoke-test the affected flows.
6. Record follow-up issues before starting the next phase.

Avoid a single application-wide visual rewrite. Decisions discovered in the pilot should be folded
back into tokens and shared components before later screens are migrated.
