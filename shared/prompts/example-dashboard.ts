export const EXAMPLE_DASHBOARD_PROMPT = `\`\`\`openui-lang
root = Card([header, kpis, share, chart, next])
header = CardHeader("Bundle size", "main vs. this branch")
kpis = Stack([m1, m2, m3], "row")
m1 = Metric("Total", "412 kB", "-38 kB", "success")
m2 = Metric("Largest chunk", "vendor.js", "180 kB")
m3 = Metric("Chunks", 14, "+2", "warning")
share = SingleStackedBarChart(["vendor", "app", "editor", "charts"], [180, 110, 72, 50])
chart = HorizontalBarChart(["vendor", "app", "editor", "charts"], [Series("delta (kB)", [-10, -10, -8, -10])])
next = FollowUpBlock([FollowUpItem("Split the editor chunk"), FollowUpItem("Show the largest modules")])
\`\`\``;
