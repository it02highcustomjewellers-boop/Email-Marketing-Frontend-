import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { campaignChartData } from "./dashboardCharts";
import { DonutChart } from "./DashboardPage";

afterEach(cleanup);

test("three period deliveries produce a total of three and exclusive percentages", () => {
  const chart = campaignChartData({ statusCounts: { Sent: 1, Seen: 1, Replied: 1, Pending: 0 } });
  expect(chart.total).toBe(3);
  expect(chart.segments).toHaveLength(3);
  expect(chart.segments.reduce((sum, item) => sum + item.value, 0)).toBeCloseTo(100);
  for (const item of chart.segments) expect(item.value).toBeCloseTo(100 / 3);
  expect(chart.segments.find(item => item.label === "Replied").count).toBe(1);
});

test("empty and invalid datasets never show demo slices", () => {
  const chart = campaignChartData({ statusCounts: { Sent: 0, Seen: -1, Failed: "invalid" } });
  expect(chart.total).toBe(0);
  render(<DonutChart total="0" label="Total Mails" type="campaign" segments={chart.segments} />);
  expect(document.querySelectorAll("circle")).toHaveLength(0);
  expect(screen.queryByText("60.0%")).not.toBeInTheDocument();
  expect(document.querySelector(".donut")).toHaveStyle({ background: "#e8edf5" });
});

test("hover uses live counts and each percentage follows its slice midpoint", () => {
  const chart = campaignChartData({ statusCounts: { Sent: 1, Seen: 2 } });
  render(<DonutChart total="3" label="Total Mails" type="campaign" segments={chart.segments} colors={chart.segments.map(item => item.color)} />);
  const hit = screen.getByLabelText("Seen: 2");
  fireEvent.mouseMove(hit, { clientX: 20, clientY: 20 });
  expect(screen.getByText("Seen")).toBeInTheDocument();
  expect(document.querySelector(".donut__tooltip small")).toHaveTextContent("2 · 66.7%");
  expect(document.querySelector(".donut__label").style.left).not.toBe("");
});
