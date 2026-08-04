# Project Memory and Mobile Focus Design

## Goal

Keep follow-up requests attached to the design the user is viewing, while
making the focused workspace clean on narrow phones. Memory must be small,
transparent, private to one project, and removable by the user.

## Scope

This change covers two related focused-design problems:

1. A prompt entered while an artifact is focused must update that artifact
   instead of starting three unrelated directions.
2. The focused action toolbar must share the top control row on phones, and no
   unexplained circular navigation control may remain visible.

It does not add an account, server-side memory, cross-project preferences, or
a full chat transcript.

## Follow-up Editing

The main composer keeps its current new-design behavior when no artifact is
focused. When a complete artifact is focused, submitting the composer uses the
existing variation request with:

- the current complete artifact HTML;
- the approved design direction;
- the new user instruction;
- the project's bounded memory entries; and
- the existing preservation, responsive, accessibility, and safety contract.

The returned complete HTML replaces only the focused artifact. The previous
HTML is added to the existing undo history before replacement. The project
stays focused, and the other two directions are not regenerated. A failed or
incomplete response leaves the current artifact untouched and shows an
actionable error.

## Per-Project Memory

Each session may store a `memory` array. One entry contains an identifier, the
user's short instruction, and a timestamp. Memory is limited to the newest
eight entries. Every instruction is trimmed, whitespace-normalized, and capped
at 240 characters before persistence and before it is sent to a provider.

Only successful follow-up instructions are remembered. New-design prompts,
generated HTML, model output, hidden reasoning, API keys, and image data are
never copied into memory.

Memory is stored with the existing session record in IndexedDB. It does not use
localStorage, and the existing maximum-session limit remains in force. Legacy
sessions without memory continue to load as an empty memory list.

## User Controls

While a design is focused, the composer shows a quiet context label:
`Editing current design`, followed by the number of remembered changes when the
count is nonzero.

The existing More menu gains `Project memory`. Selecting it opens the standard
drawer. The drawer explains that memory is local to this project and is sent to
the selected provider only during a follow-up edit. It lists entries newest
first, with an accessible delete action for each entry and a `Clear memory`
action. Empty memory has a short, non-promotional empty state.

Deleting one entry or clearing all entries updates IndexedDB through the normal
session persistence path. Deleting a project removes its memory with the
session. Wiping Flash UI data removes all project memory with the existing
database clear operation.

## Mobile Focus Layout

At phone widths, the focused Action Menu moves to the same top row as the left
header controls. It remains right aligned, uses four compact labeled tooltips,
and does not overlap the header controls at widths from 320 through 430 CSS
pixels. The focused preview starts below this shared control row.

Previous and next circular navigation arrows remain hidden at phone widths.
Responsive overflow continues to appear only as the existing labeled warning
attached to the preview. No unlabeled dot or floating circular placeholder is
shown.

## Accessibility and Privacy

- The memory drawer uses a named region and descriptive delete labels.
- Keyboard focus returns through the existing drawer behavior.
- The context label is text, not color-only state.
- Memory content is treated as untrusted user text and rendered through React.
- Provider requests receive only the bounded memory for the active project.
- No new network endpoint, analytics event, cookie, or server storage is added.

## Tests

Unit tests cover memory normalization and bounds, legacy persistence, per-entry
deletion, clearing, prompt construction, successful follow-up replacement,
failure preservation, and the new More menu entry.

Browser tests cover 320, 360, 390, and 430 CSS-pixel phone widths. They verify
that the top controls do not overlap or overflow, circular navigation remains
hidden, a focused composer request updates the current artifact rather than
creating a session, and the memory drawer can inspect and clear remembered
changes.

The full lint, type-check, unit, build, Chromium, Figma parity, dependency
audit, and whitespace checks must pass before the pull request is merged.
