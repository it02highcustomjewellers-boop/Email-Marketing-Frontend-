import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { useToast, ToastProvider } from "./ToastContext";

function Trigger() {
  const { showToast } = useToast();
  return <button onClick={() => showToast("Lead added successfully.")}>Save</button>;
}

test("shows a success message after an operation", () => {
  render(<ToastProvider><Trigger /></ToastProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(screen.getByText("Lead added successfully.")).toBeInTheDocument();
});
