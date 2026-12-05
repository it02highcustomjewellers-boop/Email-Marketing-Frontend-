import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { UserRightsModal } from "./UserRightsModal";

afterEach(cleanup);

test("Social Link access rights exposes a separately saved push permission", () => {
  const onSave = vi.fn();
  render(<UserRightsModal user={{ id: "employee", role: "Employee", accessRights: { editEmployee: false } }} viewer={{ id: "admin", role: "Administrator" }} mode="access" onSave={onSave} onClose={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: /Social Link/ }));
  const checkbox = screen.getByRole("checkbox", { name: "Push social links to users" });
  expect(checkbox).not.toBeChecked();
  fireEvent.click(checkbox);
  fireEvent.click(screen.getByRole("button", { name: "Save Rights" }));
  expect(onSave).toHaveBeenCalledWith({ accessRights: { editEmployee: false, pushSocialLinksToUsers: true } });
});
