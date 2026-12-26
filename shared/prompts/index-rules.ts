export const INDEX_RULES_PROMPT = `## Quick Rules & On-Demand Reference
- Before writing your first \`openui-lang\` block in a session (or whenever you need exact signatures, actions, or examples), call \`openui_docs\` with \`components\` (e.g. \`["Metric", "Table", "FollowUpBlock"]\`) and/or \`topics\` (\`syntax\`, \`actions\`, \`examples\`, \`content\`, \`status\`, \`charts\`, \`forms\`, \`buttons\`, \`layout\`, \`all\`).
- Requesting a container or composite component (e.g. \`Table\`, \`BarChart\`, \`Form\`, \`OptionCards\`, \`SectionBlock\`, \`Steps\`) automatically includes its paired child components and group notes.
- Put \`root = Card([...])\` on line 1 and prefer named references (\`root = Card([header, ...])\` followed by \`header = ...\`) so the UI streams progressively top-down. Every defined variable must be reachable from \`root\`.
- Arguments are strictly POSITIONAL (\`Comp(a, b)\`, never \`key: value\`); pass \`null\` to skip an optional argument before a later one.
- Use real data from this conversation and workspace; never invent numbers. User button/form answers arrive starting with \`"[OpenUI]"\` plus form values as JSON.`;
