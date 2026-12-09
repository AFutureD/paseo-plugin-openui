// Example OpenUI Lang programs for the playground and /openui-demo.

export interface OpenUiExample {
  name: string;
  title: string;
  code: string;
}

export const EXAMPLES: OpenUiExample[] = [
  {
    name: "dashboard",
    title: "Metrics and charts",
    code: `root = Card([header, kpis, tabs, next])
header = CardHeader("Test suite health", "Last 7 nightly runs")
kpis = Stack([m1, m2, m3], "row")
m1 = Metric("Pass rate", "97.4%", "+1.2 pts", "success")
m2 = Metric("Duration", "6m 12s", "-48s", "success")
m3 = Metric("Flaky tests", 3, "+1", "danger")
tabs = Tabs([t1, t2, t3])
t1 = TabItem("trend", "Trend", [line])
t2 = TabItem("suites", "By suite", [bars])
t3 = TabItem("share", "Failures", [pie])
line = LineChart(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], [Series("Passed", [912, 920, 918, 931, 940, 938, 944]), Series("Failed", [31, 27, 30, 22, 18, 20, 16])])
bars = BarChart(["api", "web", "worker", "cli"], [Series("Passed", [420, 310, 140, 74]), Series("Failed", [6, 7, 2, 1])], "stacked")
pie = PieChart(["Timeouts", "Assertions", "Network", "Other"], [7, 5, 3, 1], "donut")
next = FollowUpBlock([FollowUpItem("Show the flaky tests"), FollowUpItem("Compare with last month")])`,
  },
  {
    name: "form",
    title: "Form that answers the agent",
    code: `root = Card([header, form])
header = CardHeader("New component", "Fill in the details and I'll scaffold it")
form = Form("component", buttons, [nameField, kindField, featuresField, notesField])
nameField = FormControl("Name", Input("name", "UserAvatar", "text", {required: true, minLength: 2}))
kindField = FormControl("Kind", RadioGroup("kind", [RadioItem("Presentational", "Props in, markup out", "ui"), RadioItem("Container", "Fetches its own data", "container")], "ui"))
featuresField = FormControl("Include", CheckBoxGroup("features", [CheckBoxItem("Tests", "A spec file next to it", "tests", true), CheckBoxItem("Story", "A Storybook story", "story")]))
notesField = FormControl("Notes", TextArea("notes", "Anything else?", 3), "Optional")
buttons = Buttons([Button("Scaffold it", @ToAssistant("Scaffold the component"), "primary"), Button("Cancel", @ToAssistant("Cancel the scaffold"), "secondary")])`,
  },
  {
    name: "plan",
    title: "Plan with status",
    code: `root = Card([header, steps, progress, callout, table, actions])
header = CardHeader("Upgrade to React 19", "Step 3 of 5")
steps = Steps([s1, s2, s3, s4, s5])
s1 = StepsItem("Audit dependencies", "14 packages checked", "done")
s2 = StepsItem("Update peer ranges", "react-dom, @types/react", "done")
s3 = StepsItem("Fix type errors", "23 of 41 fixed", "current")
s4 = StepsItem("Run visual tests", "Chromatic baseline", "todo")
s5 = StepsItem("Ship behind a flag", "Gradual rollout", "todo")
progress = Progress("Type errors fixed", 23, 41, "info")
callout = Callout("warning", "Breaking change", "forwardRef is no longer needed for function components.")
table = Table([Col("Package", ["react", "react-dom", "@types/react"]), Col("From", ["18.3.1", "18.3.1", "18.3.12"]), Col("To", ["19.1.0", "19.1.0", "19.2.0"])])
actions = Buttons([Button("Continue", @ToAssistant("Continue with step 3"), "primary"), Button("Show remaining errors", @ToAssistant("List the remaining type errors"), "secondary")], "row")`,
  },
  {
    name: "reactive",
    title: "Reactive state",
    code: `$seats = [10]
$plan = "team"
root = Card([header, planField, seatField, total, actions])
header = CardHeader("Estimate", "Changes update without a new message")
planField = Select("plan", [SelectItem("team", "Team ($12/seat)"), SelectItem("business", "Business ($29/seat)")], null, null, $plan)
seatField = Slider("seats", "discrete", 1, 50, 1, null, "Seats", null, $seats)
price = $plan == "team" ? 12 : 29
total = Metric("Monthly total", "$" + price * $seats[0], $seats[0] + " seats")
actions = Buttons([Button("Use this estimate", @ToAssistant("Use the " + $plan + " plan with " + $seats[0] + " seats"), "primary")])`,
  },
];

export function findExample(name: string | undefined): OpenUiExample {
  const wanted = name?.trim().toLowerCase();
  return EXAMPLES.find((example) => example.name === wanted) ?? EXAMPLES[0];
}
