---
name: OpenCode Question
description: Use when you need to ask the user for a decision, clarify a requirement, gather preferences, or request explicit approval during OpenCode work. Design clear single-choice, multi-select, and free-text forms with accessible emojis, then handle answers, skipped questions, and dismissal correctly.
---

# Ask a useful question

Use the built-in `question` tool directly when the user asked to be consulted or when their answer would materially change the work. First resolve what you can from the conversation, project files, or safe inspection. For a low-risk, reversible choice with a clear default, proceed and state the assumption if it matters.

## Choose the shape

| Decision | Design |
| --- | --- |
| Pick one direction | Omit `multiple` or set it to `false`. Offer 2 to 4 distinct choices when practical. |
| Pick any combination | Set `multiple: true`. Say “Select all that apply.” Use it only for choices that can coexist. If zero selections has a specific meaning, do not infer it from a blank answer. |
| Give an open-ended answer | Use `options: []` and omit `multiple`. Ask for the specific detail you need and give a short format example only if useful. |
| Make a few related decisions | Put independent questions in one `questions` array, in a natural order. If one answer changes the next question or its choices, ask it first and wait. Keep the batch small. |

Send a nonempty `questions` array. Each item needs `header`, `question`, and `options`; each option needs `label` and `description`. Do not add `Other` or `Type your own answer`: the tool supplies custom input, which can also be used alongside listed choices in multi-select. There are no tool settings for defaults, required answers, selection limits, conditional branches, or a custom form title. Do not promise a review screen or a keyboard shortcut across clients.

## Write for a small screen

- **Header:** Use a short, distinct topic such as `Report format`. Keep it under 24 characters when practical so it fits the TUI tab; the tool asks for at most 30. Put no essential context in the header alone.
- **Question:** Ask one complete question the user can answer immediately. Include only the context they need to choose, such as a cost, deadline, or irreversible effect. Use plain text and short sentences. Do not rely on Markdown, color, or alignment.
- **Label:** Use 1 to 5 words of plain, parallel text. Avoid vague labels like `Yes` or `Option 2` when an action such as `Keep current behavior` is clearer. Each label must be distinct within its question: it is also the value returned when picked.
- **Description:** Use one short sentence about what happens or what the user gives up. Do not repeat the label. Give comparable detail for each option.
- **Emoji:** When it helps scanning, put one familiar emoji before each comparable label, such as `📄 Markdown` and `🌐 HTML`. Keep headers and descriptions plain. Use the same style for peers, and make the text fully understandable without the emoji. Skip emoji on exact approval words, raw values, or when the user prefers text only.
- **Recommendation:** If you have a real recommendation for a single choice, put it first and end the label with exactly ` (Recommended)`. Explain why in the description. It is not a default selection. Do not decorate a consequential approval to steer the user toward it.

## Handle the answer

- Read answers by question order. When available, use the structured `answers` array of arrays: single choices and custom text are each one string; multi-select can return several. A selected label includes its emoji and recommendation suffix. Treat custom text as one answer even if it contains commas.
- Treat `[]` in structured output or `Unanswered` in the tool's summary as no decision, not “no,” “none,” or consent. Apply an assumption only if it is safe and reversible, and state it if it affects the result. If a missing or contradictory answer blocks the work, ask only the targeted follow-up.
- For consequential actions, follow the applicable approval rules. Show the exact action, target or destination, and any exact text to be sent. If the rules require a literal reply such as `APPROVE`, ask the user to type it, unchanged, in the free-form input. No recommendation, selection of a different label, blank, dismissal, or unavailable form substitutes for approval.
- Do not collect passwords, API keys, or other secrets with this tool. Direct the user to the appropriate authentication or secret-entry flow.
- Respect dismissal as a stop signal. Do not reopen the same form automatically or act on its draft. If the tool is unavailable, denied, or the client reports it could not show the form, ask once in chat if the decision is still needed, or report the blocker in a headless run. Do not try to bypass tool permissions or reply to your own form.
- Once the answer is clear, continue the work. Confirm the choice briefly only when useful.

## Example

Ask for the report format and optional additions together because either format supports the same additions:

```json
{
  "questions": [
    {
      "header": "Report format",
      "question": "Which format should I use for the test report?",
      "options": [
        {
          "label": "📄 Markdown (Recommended)",
          "description": "Easy to review and edit in the repository."
        },
        {
          "label": "🌐 HTML",
          "description": "Easy to share as a formatted page outside the repository."
        }
      ]
    },
    {
      "header": "Extra sections",
      "question": "Which extra sections would help your readers? Select all that apply.",
      "multiple": true,
      "options": [
        {
          "label": "⏱️ Timing",
          "description": "Show which suites took the longest."
        },
        {
          "label": "🔁 Retry history",
          "description": "Show which failures passed on a later attempt."
        }
      ]
    }
  ]
}
```

For an open-ended question with no sensible choices:

```json
{
  "questions": [
    {
      "header": "Report purpose",
      "question": "What decision should the report help its readers make?",
      "options": []
    }
  ]
}
```

Read [the client behavior reference](references/client-behavior.md) if you need to explain controls, troubleshoot a form, or verify support on a particular client.
