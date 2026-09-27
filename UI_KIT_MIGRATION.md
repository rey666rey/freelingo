# UI Kit Migration Plan

Status: planned

Design reference: [Obra shadcn/ui Kit — Community Edition](https://www.figma.com/community/file/1514746685758799870/shadcn-ui-kit-community-edition)

## Goal

Modernize FreeLingo's interface around the Obra shadcn/ui design language while preserving the
application's learning flows, accessibility, responsive behavior, and petroleum-blue identity.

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
- Keep the solid blue-tinted FreeLingo identity; do not copy a generic kit theme unchanged.
- Keep dormant FAQ, learner Feedback, and Contact screens outside the redesign until they are restored
  to the product.
- Complete lint, type checking, relevant tests, visual review, and a production smoke check before
  closing each implementation phase.

## Phase 0 — Design baseline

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

Completion criteria: no active user-facing route relies on the legacy visual layer, except an
explicitly documented temporary exception.

## Phase 5 — Consolidation

1. Remove superseded styles and duplicate components only after their final consumer is migrated.
2. Confirm that no raw legacy colors or abandoned presentation utilities remain in active routes.
3. Recheck theme contrast, responsive layouts, keyboard use, reduced motion, and long translations.
4. Synchronize the architecture and affected domain specifications with the final component system.
5. Record the completed UI migration in `CHANGELOG.md` and follow `specs/version.md` if a release bump
   is warranted.

Completion criteria: the active application has one documented token system and one preferred set of
shared UI primitives.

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
