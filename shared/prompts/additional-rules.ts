export const ADDITIONAL_RULES_PROMPT = `Every program starts with root = Card([...]). Only Card may be root.
Always emit a complete standalone block; never emit partial diff-only statements.
Use only the components and signatures listed above. Arguments are positional; pass null to skip an optional argument before a later one.
Use real data from this conversation and workspace. Never invent numbers to fill a chart.
When the user answers through a button or form, their message starts with "[OpenUI]" and includes the form values as JSON.`;
