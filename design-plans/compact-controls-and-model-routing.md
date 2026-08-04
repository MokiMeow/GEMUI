# Make controls compact, legible, and model-aware

Written against: 306a4f344b398b183fbf8acfe3a59a95f2f9d31c

## Evidence chain

- Surface: `GEMUI workspace prompt bar, focused-artifact action menu, image generator drawer`
- Problem: The focused text input receives a second rectangular focus treatment inside the pill, the native image-model menu clips its longest label, and icon-only artifact actions do not expose visible names on hover. The product also has no compact place to choose the text-generation model or understand its price.
- Design evidence: User screenshots 1 and 2; `styles/base.css`, `styles/bottom-bar.css`, `styles/image-generator.css`, `components/ActionMenu.tsx`, `components/Tooltip.tsx`, `services/gemini/models.ts`
- Owner: `bottom input composition, shared tooltip, image-generation form, new model picker`
- Scope and affected surfaces: `App.tsx`, `components/ActionMenu.tsx`, `components/ImageGeneratorPanel.tsx`, `components/Tooltip.tsx`, provider settings and model registry, related styles and tests
- Uncertainty: Provider availability is account-specific, so unavailable models must return a useful provider error without implying universal access.

## Design decision

Keep GEMUI's restrained dark, rounded control language. Move the input focus indicator to the outer pill, give every icon action the existing tooltip behavior, make the image-model choice a full-width field, and add one compact model button beside the prompt. Its popover presents three recommended intents first, then an expandable provider-grouped list with model purpose, connection state, and list price.

## Reuse

- `Tooltip`, `Dialog`, `--bg-*`, `--text-*`, `--border-*`, `--radius-*`, and existing menu motion tokens
- Exemplar: `components/Header.tsx`
- New primitive: `ModelPicker` is required because native select menus cannot present provider, capability, connection, and price information accessibly in the available width. It belongs in `components/` and is shared by the prompt bar and provider settings.

## Changes

1. `styles/bottom-bar.css` and `styles/base.css`
   - Change: Render one visible focus state on `.input-container`; suppress the nested input ring only while the parent provides the accessible replacement.
   - Preserve: Keyboard discoverability, input dimensions, loading and disabled states.
   - Verify: Tabbing to the prompt produces one clean pill outline with no inner rectangle.
2. `components/ImageGeneratorPanel.tsx` and `styles/image-generator.css`
   - Change: Give model selection a full row with non-clipped labels; keep aspect and size as equal secondary fields.
   - Preserve: Current image models, prompt, results, reference, and download behavior.
   - Verify: Every model name is readable at 440px drawer width and on mobile.
3. `components/ActionMenu.tsx`
   - Change: Wrap every icon action in the existing hover/focus tooltip primitive.
   - Preserve: ARIA names, pressed state, dropdown behavior, and action order.
   - Verify: Each icon exposes its name on hover and keyboard focus.
4. `services/ai/models.ts`, provider credential state, `components/ModelPicker.tsx`, and `App.tsx`
   - Change: Add a curated Gemini, OpenAI, Claude, DeepSeek, and Kimi model registry with exact provider IDs, purpose labels, speed/quality intent, and current list pricing. Keep keys session-only by default and call official provider APIs directly.
   - Preserve: Gemini as the default and all local-first behavior.
   - Verify: A user can understand, connect, select, and generate with each provider without a crowded always-visible panel.

## Scope

- Inherit: New-design generation, variation generation, visual AI edit, and style chips use the active text model.
- Verify: Image generation stays on Gemini image models and clearly says so.
- Exclude: Hosted team key management, subscriptions, and provider billing aggregation.

## Validation

- Product: Connect one provider, choose a model, generate, change model, and inspect the recorded model on generated artifacts.
- Interface: Landing and active workspace at 390x844, 768x1024, 1280x800, and 1440x900; keyboard and pointer model selection; narrow image drawer.
- System: Reuse `Tooltip` and current tokens; do not introduce a second modal or menu language.
- Repository: `npm run check && npm run test:browser` -> all checks pass.

## Stop conditions

- Stop if an official provider endpoint does not permit direct browser CORS or requires exposing an application-owned secret. Do not silently add a generic proxy.

## Design documentation

- After acceptance and validation: Document provider routing, direct-request privacy, current model catalog, and price-date caveat in `README.md`.
