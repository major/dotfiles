---
name: question-tool
description: Use when deciding whether or how to ask the user for input in OpenCode, especially for unclear requirements, implementation tradeoffs, preference interviews, or several related decisions. Helps choose between proceeding, asking one focused question, and batching independent choices.
---

# Ask for decisions that change the work

Before interrupting, identify what you would do differently depending on the answer. If you need a fact the repository or docs can supply, look it up. If the user has already decided, follow that decision. For a small, reversible detail with a reasonable default, proceed and mention the assumption if it matters.

When the decision belongs to the user, call `question` directly. Ask at the last point where you can still act on the answer without rework. Do not present choices as prose and then proceed as though the user selected one.

## Build the smallest useful form

- Keep the `question` field to one or two short lines. If the material to approve is longer, show it in full in a session message first. Then call `question` with a short prompt that names the decision, such as “Approve the migration plan above?” Do not repeat the plan in the form.
- Ask one complete question per decision. Keep the header within 30 characters. Use short, distinct option labels (aim for 1 to 5 words); explain the practical consequence in each description.
- For every question, choose one option to recommend to the user. Put it first, end its label with `(Recommended)`, and briefly explain why in its description. If a fact is unknown, recommend a way to verify it rather than guessing its value.
- Use single select for alternatives. Set `multiple: true` only when choices can coexist. Custom text is always available, so omit “Other.”
- Batch independent decisions in one nonempty `questions` array. If an answer changes which question to ask next, wait for it and then make a second call. There is no conditional branching within a form.

**Example:** Before changing a public API used by older clients, ask about compatibility. Do not ask which test file to edit if the repository already establishes that.

```json
{
  "questions": [{
    "header": "API compatibility",
    "question": "Should clients using the old field name keep working after this release?",
    "options": [
      {"label": "Keep compatibility (Recommended)", "description": "Accept both names so existing clients can upgrade separately."},
      {"label": "Require migration", "description": "Accept only the new name. Clients must update with this release."}
    ]
  }]
}
```

For a multi-select example, ask “Which channels should receive failure alerts?” with choices such as Email and Chat. For a dependent follow-up, ask for the chat destination only if Chat was selected and the destination is not already known.

## Act on the response

Match answers to questions by position. Each answer is a list of strings, including for single select. Honor typed answers as well as listed choices. If a typed answer conflicts with another selection, clarify only the conflict.

An empty answer, dismissal, or tool failure is not approval. If a required decision is still missing, leave the dependent action undone. If the form is unavailable, ask in chat when possible. A recommendation is not a preselected default, and a form does not replace a separate permission or exact-approval requirement.

Version reference: [OpenCode v2.5.1 tool](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/core/src/tool/plugin/question.ts), [input schema](https://github.com/anomalyco/opencode/blob/v2.5.1/packages/schema/src/question.ts), and [current interaction docs](https://opencode.ai/docs/tools#question).
