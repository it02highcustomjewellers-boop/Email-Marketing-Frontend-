import { render, screen, fireEvent, cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { SocialLinksPage } from "./SocialLinksPage";
import { socialLinksApi } from "../../../api/social-links.api";

vi.mock("../../../hooks/usePermissions", () => ({ usePermissions: () => ({ can: () => true }) }));
vi.mock("../../../api/social-links.api", () => ({ socialLinksApi: { list: vi.fn(), pushToUsers: vi.fn() } }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

test("three cards offer push, custom links do not, and only checked links are sent", async () => {
  socialLinksApi.list.mockResolvedValue({ data: [
    { _id: "selected", name: "Canva", url: "https://canva.com/", category: "social", selected: true },
    { _id: "unchecked", name: "Other", url: "https://example.com/", category: "social", selected: false },
  ] });
  socialLinksApi.pushToUsers.mockResolvedValue({ message: "Selected links pushed to 2 employees." });
  render(<MemoryRouter><SocialLinksPage /></MemoryRouter>);
  await screen.findByText("Canva");
  const buttons = screen.getAllByRole("button", { name: "Push to users" });
  expect(buttons).toHaveLength(3);
  expect(document.querySelector(".link-section.custom .social-push-actions")).toBeNull();
  expect(buttons[1]).toBeDisabled();
  fireEvent.click(buttons[0]);
  await waitFor(() => expect(socialLinksApi.pushToUsers).toHaveBeenCalledWith("social", ["selected"]));
  expect(await screen.findByRole("status")).toHaveTextContent("2 employees");
});
