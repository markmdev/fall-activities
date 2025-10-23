# project plan: fall activities

## product vision
- deliver a social ai photo app that feels like a candid fall travel diary shared by downtown twenty-somethings.
- users take a quick selfie, instantly receive a curated fall adventure shot, and share it with friends without thinking about prompts or staging.
- every surface, from onboarding to feed, keeps lowercase copy and a warm retro film vibe reminiscent of bereal and retro.app.

## guiding principles
- **no cognitive load**: selfie + tap generates an activity, destination, and scene picked by the system prompt; no prompt editing anywhere.
- **fall-first aesthetic**: palettes, overlays, and typography lean into muted oranges, deep reds, and film grain. leverage existing animated gradients but introduce collage layouts for feeds and shares.
- **togetherness built-in**: generating shots with friends should feel as simple as tagging them. surface friend status contextually (pending, accepted) while keeping ui minimal.
- **privacy and trust**: clarify where selfies are stored and how ai uses them. align with current supabase storage + clerk auth setup.

## primary user journeys
- **onboard + capture**: new user signs up with clerk, uploads or snaps an avatar (single photo flow from `useProfile().uploadAvatar`), then generates their first fall activity.
- **co-create with friends**: user invites friends (via `useFriends` hooks), selects accepted friends as co-participants, and receives a multi-person ai image.
- **share + engage**: user browses the feed (`useFeed`), likes via `useLikes`, adds comments with `useComments`, and manages notifications of new friend activity.

## system overview check
- next.js app router (15.x) with tailwind 4, lucide icons, and custom animated landing page already scaffolded in `src/app/page.tsx` and `src/components`.
- clerk provides auth + session context; profiles persist in supabase via `src/lib/supabase` clients and webhook flow described in `docs/webhook-setup.md`.
- ai pipeline uses the gemini nano banana service (`src/lib/services/nano-banana.service.ts`) with fall activity templates stored in the database and accessed through `useActivities`.
- social graph, feed, likes, and comments endpoints are implemented (see `docs/backend-complete-summary.md`, `docs/phase-2-complete.md`) with matching react hooks in `src/hooks`.

## system architecture
```text
┌───────────────────────────────────────┐
│             Cloudflare CDN            │
│    edge cache & static distribution   │
└────────────────────┬──────────────────┘
                     │
┌────────────────────▼──────────────────┐           ┌─────────────────────────────┐
│        NextJS App (App Router)        │──────────▶│     Generation Orchestrator │
│  ui surfaces & api route orchestration│           │     prompt & image pipeline │
└───────────────┬──────────────┬────────┘           └──────────────┬──────────────┘
                │              │                                   │
                │              │                                   │
┌───────────────▼────┐  ┌──────▼─────────┐                         │
│        clerk.      │  │    Supabase    │                         │
│ user auth + session│  │   postgres db  │                         │
└────────────────────┘  └────────────────┘                         │
                                                                   │
                                                                   │
                                            ┌──────────────────────▼─────────────────┐
                                            │           gemini-2.5-flash             │
                                            │           prompt generation            │
                                            └──────────────────┬─────────────────────┘
                                                               │
                                            ┌──────────────────▼─────────────────────┐
                                            │               imagen 3                 │
                                            │             scene rendering            │
                                            └──────────────────┬─────────────────────┘
                                                               │
                                            ┌──────────────────▼─────────────────────┐
                                            │             nano banana                │
                                            │          people compositing            │
                                            └────────────────────────────────────────┘
```

## feature workstreams

### 1. onboarding + capture foundation
- audit existing auth flow (`src/app/sign-in`, `sign-up`) and ensure avatar upload immediately follows successful sign-up; auto-route new users to an upload modal if `profile.avatar_url` is missing.
- build a mobile-leaning selfie capture/ upload component using browser media + fall back to file upload; store using `useProfile().uploadAvatar` and confirm storage policy.
- add clear copy about storage/security referencing supabase bucket config from `docs/backend-complete-summary.md`.
- implement brand-consistent progress nudges (lowercase, no emojis) guiding users from selfie capture to first generation.

### 2. ai generation experience
- wire a generation composer screen that:
  - surfaces a prominent "generate fall adventure" cta.
  - displays current avatar(s) and allows adding friends (pull from `useFriends('accepted')`).
  - calls `useGenerateImage().generateImage` with `generationType: 'suggested'` to keep server-controlled randomization.
  - shows loading states with ambient motion (match landing animations) and returns result cards that highlight location pin + activity metadata.
- enforce system-driven randomness by hiding/locking activity selection; optionally show "respin" that re-triggers generation without exposing prompts.
- log generation outcomes in analytics (supabase `images` table already stores metadata) and prep hooks for feature flags if future manual selection is desired.

### 3. social graph + collaborative shots
- introduce a friends hub view that unifies requests (`useFriends('pending')`), accepted friends, and search (`useUserSearch`) with thoughtful empty states.
- design the "generate together" flow: multi-select friends, display confirmation of which avatars will appear, and ensure backend receives `participantIds` including self.
- update feed cards to badge multi-user images (e.g., "you + alex at koyo viewings") pulling participant display names from image payloads.
- provide inline controls for sending/accepting requests directly from profile previews, minimizing navigation friction.

### 4. feed, comments, and reactions polish
- craft a two-column collage feed for desktop while maintaining stacked cards on mobile; leverage existing `BentoShowcase` visuals for inspiration.
- ensure each card shows: generated photo, activity label, location pin, timestamp, like count, and comment preview (first 1-2 comments).
- implement optimistic updates using `useLikes` and `useComments`, matching hooks' optimistic logic; add toast/snackbar feedback routed through a central notification provider.
- enable deep linking to detail view via `/dashboard/images/[id]` (check existing route stubs in `src/app/dashboard`), loading `useImageDetails` for metadata + full comment thread.

### 5. community + growth surfaces
- build a lightweight "today's fall drop" module rotating featured destinations based on recent generation data; rely on `useFeed` or dedicated endpoint once available.
- integrate share/export options (download to camera roll, copy link) ensuring file urls from supabase storage are time-bound and watermarked with brand overlay.
- prepare for web push or email notifications (via clerk + supabase functions) for friend requests and new co-generated images.

## timeline proposal (6-week sprint cadence)
- **week 1: discovery + foundations**
  - finalize brand system (color, typography, collage motifs) and audit auth/avatar flow.
  - stub generation composer and confirm nano banana prompt contract.
- **week 2: selfie capture + first generation**
  - ship avatar capture/upload, error states, and mandatory first-generation path.
  - connect generate api, render result gallery, and handle retries.
- **week 3: social graph & collaborative generation**
  - build friends hub, search, and inline request ux.
  - enable multi-participant generation end-to-end with success tracking.
- **week 4: feed polish + engagement loops**
  - redesign feed collage, add likes/comments ui, and detail view.
  - implement optimistic updates and notifications for interactions.
- **week 5: community surfaces + qa**
  - add featured fall drop module, sharing tools, and analytics instrumentation.
  - run accessibility audit (focus ring, contrast) and cross-device testing.
- **week 6: hardening + launch prep**
  - bug bash, performance tuning (image caching, streaming), and privacy copy review.
  - prepare launch checklist, production supabase policies, and fallback messaging.

## dependencies & open questions
- confirm rights and quotas for gemini nano banana model: usage caps, latency, multi-person support reliability.
- validate supabase storage costs for high-res images; consider background jobs to create lower-res feed thumbnails.
- clarify whether push/email notifications require external providers beyond clerk and supabase.
- align on analytics stack (posthog vs amplitude) and ensure event schemas respect privacy commitments.

## testing + quality gates
- unit test hooks in `src/hooks` using mocked api responses; emphasize generation flow and social mutations.
- integration test critical journeys with playwright (selfie upload, generation, friend co-create, feed interaction).
- add smoke tests in ci (`npm run lint`, `npm run test` once harness added) before deploy.
- instrument real-time monitoring for api latency (especially `/api/generate-image`) and supabase rate limits.

## launch checklist highlights
- production clerk + supabase credentials stored via next.js environment variables; verify middleware in `src/middleware.ts` guards private routes.
- set up webhooks in production per `docs/webhook-setup.md` and confirm retries are idempotent.
- pre-seed activities dataset in production with location metadata and translations where needed.
- draft release comms, beta sign-up flow, and in-app onboarding tour using modal-driven steps.

