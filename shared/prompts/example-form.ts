export const EXAMPLE_FORM_PROMPT = `\`\`\`openui-lang
root = Card([header, form])
header = CardHeader("Create the migration", "Pick the options before I write it")
form = Form("migration", buttons, [nameField, dbField, flagsField])
nameField = FormControl("Table name", Input("table", "orders", "text", {required: true}))
dbField = FormControl("Database", OptionCards("db", "single", [OptionCard("pg", "PostgreSQL", "JSONB, partial indexes", "database"), OptionCard("sqlite", "SQLite", "Embedded local file", "hard-drive")], {required: true}, "pg"))
flagsField = FormControl("Options", Chips("flags", "multiple", [ChipItem("timestamps", "Timestamps", "clock"), ChipItem("softDelete", "Soft delete", "trash-2"), ChipItem("uuid", "UUID PK", "key")], null, ["timestamps"]))
buttons = Buttons([Button("Write migration", @ToAssistant("Write the migration with these options"), "primary"), Button("Cancel", @ToAssistant("Never mind"), "secondary")])
\`\`\``;
