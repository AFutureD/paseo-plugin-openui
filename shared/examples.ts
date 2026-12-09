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
    code: `root = Card([header, kpis, share, tabs, next])
header = CardHeader("Test suite health", "Last 7 nightly runs")
kpis = Stack([m1, m2, m3], "row")
m1 = Metric("Pass rate", "97.4%", "+1.2 pts", "success")
m2 = Metric("Duration", "6m 12s", "-48s", "success")
m3 = Metric("Flaky tests", 3, "+1", "danger")
share = SingleStackedBarChart(["Passed", "Flaky", "Failed", "Skipped"], [944, 3, 16, 12])
tabs = Tabs([t1, t2, t3, t4])
t1 = TabItem("trend", "Trend", [line])
t2 = TabItem("suites", "By suite", [bars])
t3 = TabItem("latency", "Latency vs RPS", [scatter])
t4 = TabItem("share", "Failures", [pie])
line = LineChart(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], [Series("Passed", [912, 920, 918, 931, 940, 938, 944]), Series("Failed", [31, 27, 30, 22, 18, 20, 16])])
bars = BarChart(["api", "web", "worker", "cli"], [Series("Passed", [420, 310, 140, 74]), Series("Failed", [6, 7, 2, 1])], "stacked")
scatter = ScatterChart([ScatterSeries("Endpoints", [Point(18, 420, 8, "/health"), Point(45, 310, 14, "/search"), Point(82, 190, 20, "/report"), Point(120, 110, 12, "/export")])], "P95 Latency (ms)", "Throughput (req/s)")
pie = PieChart(["Timeouts", "Assertions", "Network", "Other"], [7, 5, 3, 1], "donut")
next = FollowUpBlock([FollowUpItem("Show the flaky tests"), FollowUpItem("Compare with last month")])`,
  },
  {
    name: "form",
    title: "Form with OptionCards & Chips",
    code: `root = Card([header, form])
header = CardHeader("New component", "Fill in the details and I'll scaffold it")
form = Form("component", buttons, [nameField, kindField, featuresField, targetDateField, notesField])
nameField = FormControl("Name", Input("name", "UserAvatar", "text", {required: true, minLength: 2}))
kindField = FormControl("Kind", OptionCards("kind", "single", [OptionCard("ui", "Presentational", "Props in, markup out", "layout-template"), OptionCard("container", "Container", "Fetches its own data", "database")], {required: true}, "ui"))
featuresField = FormControl("Include", Chips("features", "multiple", [ChipItem("tests", "Unit tests", "test-tube"), ChipItem("story", "Storybook", "book-open"), ChipItem("docs", "Docs", "file-text")], null, ["tests"]))
targetDateField = FormControl("Target release", DatePicker("releaseDate", "single"), "Optional milestone date")
notesField = FormControl("Notes", TextArea("notes", "Anything else?", 3), "Optional")
buttons = Buttons([Button("Scaffold it", @ToAssistant("Scaffold the component"), "primary"), Button("Cancel", @ToAssistant("Cancel the scaffold"), "secondary")])`,
  },
  {
    name: "plan",
    title: "Plan & structured report",
    code: `root = Card([header, highlights, sections, actions], [src1])
header = CardHeader("Upgrade to React 19", "Step 3 of 5")
highlights = ContextCardBlock([c1, c2], @ToAssistant("Explain this upgrade area"))
c1 = ContextCardItem("types", "Type migration", "23 of 41 errors resolved across shared packages.", "info", "code")
c2 = ContextCardItem("risk", "Breaking changes", "forwardRef wrappers can be simplified to plain ref props.", "warning", "triangle-alert")
sections = SectionBlock([secSteps, secPackages], true)
secSteps = SectionItem("steps", "Rollout steps", [steps, progress, callout])
steps = Steps([s1, s2, s3, s4, s5])
s1 = StepsItem("Audit dependencies", "14 packages checked", "done")
s2 = StepsItem("Update peer ranges", "react-dom, @types/react", "done")
s3 = StepsItem("Fix type errors", "23 of 41 fixed", "current")
s4 = StepsItem("Run visual tests", "Chromatic baseline", "todo")
s5 = StepsItem("Ship behind a flag", "Gradual rollout", "todo")
progress = Progress("Type errors fixed", 23, 41, "info")
callout = Callout("warning", "Breaking change", "forwardRef is no longer needed for function components.")
secPackages = SectionItem("packages", "Package matrix", [table])
table = Table([Col("Package", ["react", "react-dom", "@types/react"]), Col("From", ["18.3.1", "18.3.1", "18.3.12"]), Col("To", ["19.1.0", "19.1.0", "19.2.0"])], true)
actions = Buttons([Button("Continue", @ToAssistant("Continue with step 3"), "primary"), Button("Show remaining errors", @ToAssistant("List the remaining type errors"), "secondary")], "row")
src1 = { title: "React 19 Upgrade Guide", sourceName: "react.dev", url: "https://react.dev/blog/2024/04/25/react-19-upgrade-guide" }`,
  },
  {
    name: "reactive",
    title: "Reactive state",
    code: `$seats = [10]
$plan = "team"
root = Card([header, planField, seatField, total, breakdown, actions])
header = CardHeader("Estimate", "Changes update without a new message")
planField = Chips("plan", "single", [ChipItem("team", "Team ($12/seat)", "users"), ChipItem("business", "Business ($29/seat)", "briefcase")], null, null, $plan)
seatField = Slider("seats", "discrete", 1, 50, 1, null, "Seats", null, $seats)
price = $plan == "team" ? 12 : 29
total = Metric("Monthly total", "$" + price * $seats[0], $seats[0] + " seats", "info")
breakdown = EntityList([{left: "Unit price", right: "$" + price, rightVariant: "number"}, {left: "Seats", right: "" + $seats[0], rightVariant: "number"}], {left: "Item", right: "Value"}, {left: "Total / mo", right: "$" + price * $seats[0], rightVariant: "number"})
actions = Buttons([Button("Use this estimate", @ToAssistant("Use the " + $plan + " plan with " + $seats[0] + " seats"), "primary")])`,
  },
];

export function findExample(name: string | undefined): OpenUiExample {
  const wanted = name?.trim().toLowerCase();
  return EXAMPLES.find((example) => example.name === wanted) ?? EXAMPLES[0];
}
