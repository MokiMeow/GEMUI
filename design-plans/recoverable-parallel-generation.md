# Make every design direction observable and recoverable

Written against: 306a4f344b398b183fbf8acfe3a59a95f2f9d31c

## Evidence chain

- Surface: `three-card generation workspace`
- Problem: Only two artifacts start concurrently, so the third card can remain blank while the first two finish. Failures erase partial output and offer no direction-level retry or reason.
- Design evidence: User screenshot 3; `App.tsx: generation`, `components/ArtifactCard.tsx`, `utils/asyncPool.ts`, `types.ts`
- Owner: `generation orchestration and ArtifactCard state presentation`
- Scope and affected surfaces: generation state, provider errors, artifact retry, stop behavior, session persistence, tests
- Uncertainty: Provider rate limits vary, so retries need independent cancellation and honest provider error text.

## Design decision

Start all three approved directions together, retain partial output when a stream fails, record progress and provider/model provenance per card, and turn every failed card into a clear recoverable state with Retry. Completion remains per artifact, so one failure cannot hide or invalidate the other two.

## Reuse

- `Artifact.status`, `GeminiRequestError`, `normalizeArtifactHtml`, `Toast`, and local IndexedDB persistence
- Exemplar: `components/modals/ErrorModal.tsx` for useful recovery copy

## Changes

1. `types.ts` and persistence sanitization
   - Change: Store direction metadata, provider/model, start time, completion time, and progress phase per artifact.
   - Preserve: Existing sessions migrate with safe defaults.
   - Verify: Refreshing keeps completed/error states and retry metadata without storing keys.
2. `App.tsx` generation orchestration
   - Change: Launch three artifact streams concurrently after planning; isolate failures; retain partial HTML; add direction-level retry and per-request abort ownership.
   - Preserve: One Stop action cancels the active set and marks only unfinished work stopped.
   - Verify: All three cards enter an active state without waiting; one mocked failure leaves two completed cards and one retryable card.
3. `components/ArtifactCard.tsx` and `styles/stage.css`
   - Change: Show planning, waiting-for-model, streaming, finalizing, complete, stopped, and failed states; include elapsed time, partial-output note, error reason, and Retry.
   - Preserve: Card focus, keyboard opening, iframe sandboxing, and responsive scale.
   - Verify: A blank card is never ambiguous and Retry only regenerates that direction.

## Scope

- Inherit: New design sets and retried directions.
- Verify: History, favorites, navigation, persistence, and stop generation.
- Exclude: Background jobs after the browser closes.

## Validation

- Product: Generate three directions with mocked staggered responses and one failure, retry the failure, then stop a second run.
- Interface: Long provider errors, partial HTML, and slow first-token states remain readable in all grid sizes.
- System: One artifact owns one request lifecycle; no global error overwrites successful siblings.
- Repository: `npm run check && npm run test:browser` -> all checks pass.

## Stop conditions

- Stop if a provider cannot stream or return complete HTML within its documented output limit; mark that model unsupported instead of truncating silently.

## Design documentation

- After acceptance and validation: Add generation states, retry behavior, and provider limitations to `README.md` and `CHANGELOG.md`.
