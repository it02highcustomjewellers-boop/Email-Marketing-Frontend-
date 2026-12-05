import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { MemoryRouter, Routes, Route, useNavigate } from "react-router-dom";
import { StatCard } from "./index";
afterEach(cleanup);
function Dashboard() {
  const navigate = useNavigate();
  return <StatCard label="Total Leads" value="3" note="Total leads" change="0%" icon={() => <svg data-testid="card-icon" />} onClick={() => navigate("/dashboard/leads?userId=owner")} />;
}
test.each(["title", "value", "icon", "button", "menu"])("clicking card %s opens the leads route", target => {
  render(<MemoryRouter initialEntries={["/dashboard"]}><Routes><Route path="/dashboard" element={<Dashboard />} /><Route path="/dashboard/leads" element={<h1>Lead records</h1>} /></Routes></MemoryRouter>);
  const targets = { title: () => screen.getByText("Total Leads"), value: () => screen.getByText("3"), icon: () => screen.getByTestId("card-icon"), button: () => screen.getByRole("button", { name: "View Total Leads" }), menu: () => screen.getByRole("button", { name: "More options for Total Leads" }) };
  fireEvent.click(targets[target]());
  expect(screen.getByRole("heading", { name: "Lead records" })).toBeInTheDocument();
});
