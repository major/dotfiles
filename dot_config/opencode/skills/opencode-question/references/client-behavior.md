# OpenCode V2 question tool: client behavior

Source audit: `opencode@v2` at `4617210822`. The local CLI reported `v2.5.1`. Client behavior below is from source inspection, not a live check of each client. Start with the [V2 tool docs](https://opencode.ai/docs/tools#question) when checking newer releases.

## Model-facing contract

- The built-in tool is direct, outside Code Mode, and checks permission `question` with resource `*`. It can be unavailable to the current agent. The permission to ask is separate from the user's answer.
- The `questions` array must contain at least one item; an item's `options` array can be empty. The header and label lengths are guidance in the schema, not enforced size constraints. There is no maximum question or option count in the tool schema.
- The tool creates a form titled `Questions`. Each field uses the header as its title and the question as its description. `multiple: true` creates a multiselect; otherwise it is a string field. Labels are both display text and values. Descriptions are plain text. Custom input is always enabled and fields are not required.
- The tool waits for the form to settle. A reply returns one `answers` entry per question in input order. An omitted field becomes `[]`; the model-facing text calls it `Unanswered` and joins multi-select values with commas. Prefer structured values when available. A normal interactive dismissal cancels the form and interrupts the step without a model-facing answer. An unsupported client can cancel with a message so the model can continue without an answer.
- Generic forms have more controls, including required fields, defaults, validation, visibility conditions, and other input types. They are not fields accepted by `question`.

## Interactive clients

| Client | Selection and navigation | Review and dismissal |
| --- | --- | --- |
| Full TUI | Numbered rows, Up/Down or `k`/`j`, Enter or `1` to `9`, and mouse when enabled. Space toggles multiselect. Left/Right, `h`/`l`, or Tab/Shift+Tab move between fields outside the editor. Short headers may be clickable tabs; narrow layouts show counters. The custom row supports inline typing and paste. | A lone single choice can submit immediately. A lone multiselect or a batch has a separate Submit page with answer summaries. Enter in the custom editor confirms text; for multiselect it stays on the field. Esc closes the editor without undoing its draft and dismisses the form outside the editor. |
| Mini | Blocking terminal footer with a position indicator, not clickable field tabs. Up/Down or `k`/`j`, Enter or `1` to `9`, Tab/Shift+Tab, Left/Right or `h`/`l`, and PgUp/PgDn for overflow. Enter toggles listed multiselect rows; no Space binding. First activation may scroll a hidden row into view. Production Mini does not capture the mouse. | A lone single choice can submit immediately. A lone multiselect or a batch has a scrollable Review. Custom input opens a separate editor; Enter commits and advances, including for multiselect, or submits a lone single choice. Esc cancels even inside that editor. |
| Web and Desktop | Shared question dock. Radio or checkbox buttons do not advance automatically. Clickable progress segments, Back, Next, and Submit. With focus in the options, arrows and Home/End move focus without changing the answer. Cmd/Ctrl+Enter advances or submits. Back also supports Cmd+`[` on Apple platforms and Alt+Left elsewhere. The chevron minimizes the choices without settling the form. | No separate pre-submit review. Custom text updates the draft live; Enter closes the editor, Shift+Enter inserts a newline, and Esc closes it without undoing the draft. Dismiss or Esc in the dock outside the editor cancels. Multiselect has a separate toggle for its custom entry. |

- All three can submit unanswered fields. The transcript may show a separate summary after submission, which is not a review step. Mini's compact transcript shows up to four question and answer pairs plus a remainder count. The full TUI and app show answer summaries, and the app marks dismissed questions.
- Field text is rendered as plain text, not Markdown. The full TUI caps visible tab headers at 24 and review labels at 40 using JavaScript string length, not terminal cell width. Mini wraps text and uses terminal width to lay out descriptions. The app wraps descriptions and clamps minimized question text to three lines. Emoji glyph and width depend on the font and client.
- Mini has a code-derived edge case: re-editing a custom multiselect answer can leave the old value selected. This was not reproduced live. If two custom values appear contradictory, clarify rather than silently choosing one.

## Other clients

- Noninteractive `opencode run` does not collect answers. The normal V2 path cancels the form with model-facing feedback. Auto-approving permissions does not supply a user answer.
- ACP clients must advertise form elicitation. A supported client receives single-choice enums, multiselect arrays, and separate custom text fields for choice questions. For single choice, nonempty custom text takes precedence; for multiselect it is appended. No particular layout is guaranteed. ACP does not elicit credential-like prompts; do not ask for secrets with this tool. Forms that cannot be shown are canceled with feedback for `question`.
- A custom API client can list, read, reply to, and cancel session forms. These are client operations, not alternatives for an agent to manufacture an answer. See the [V2 API reference](https://opencode.ai/docs/build/api).

## Source map

| Behavior | Source in the `opencode` reference |
| --- | --- |
| Contract, form mapping, reply, and cancellation | `packages/schema/src/question.ts`; `packages/core/src/tool/plugin/question.ts:12-45,54-110,119-131`; `packages/core/src/session/runner/step.ts:212-227` |
| Form validation and session API | `packages/schema/src/form.ts`; `packages/core/src/form.ts:150-214,235-254`; `packages/server/src/handlers/session.ts:645-718` |
| Full TUI form and summary | `packages/tui/src/routes/session/form.tsx`; `packages/tui/src/routes/session/index.tsx:1494-1527,3473-3505` |
| Mini form, layout, and summary | `packages/tui/src/mini/footer.form.tsx`; `packages/tui/src/mini/form.shared.ts`; `packages/tui/src/mini/runtime.lifecycle.ts:152-169`; `packages/tui/src/mini/tool.ts:614-628,797-825` |
| Shared Web and Desktop dock and summary | `packages/app/src/session/requests/session-question-dock.tsx`; `packages/app/src/session/composer/session-composer-region.tsx:37-69`; `packages/session-ui/src/tools/tool-renderer.tsx:2470-2524` |
| Headless and ACP handling | `packages/cli/src/run/noninteractive.ts:69-74,188-207`; `packages/cli/src/acp/elicitation.ts:19-23,35-71,131-215` |
