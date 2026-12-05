import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { CreateSequencePage } from "./CreateSequencePage";
import { sequencesApi } from "../../../api/sequences.api";
import { sequenceDraftKey, readSequenceDraft } from "../../../utils/sequenceDraft";
import { businessLinksApi } from "../../../api/social-links.api";
const auth = vi.hoisted(() => ({ user: { id: "owner" } }));
vi.mock("../../../hooks/useAuth", () => ({ useAuth: () => auth }));
vi.mock("../../../api/sequences.api", () => ({ sequencesApi: { listMine: vi.fn(), updateMine: vi.fn(), createMine: vi.fn(), preflight: vi.fn() } }));
vi.mock("../../../api/social-links.api", () => ({ businessTypesApi: { list: async () => ({ data: [{ name: "B2C" }] }) }, businessLinksApi: { get: vi.fn() } }));
vi.mock("../../../api/productLinks.api", () => ({ productLinksApi: { list: async () => ({ products: [] }) } }));
const sequence = { _id: "seq", step: 1, gapDays: 0, variant: "A", businessType: "B2C", subject: "Hello",
  content: "<p>Original message</p>", status: "draft", actionLinks: { links: [{ label: "Instagram", url: "https://instagram.com/example", enabled: true }] } };
function mount(value = sequence) { return render(<MemoryRouter initialEntries={[{ pathname: "/master/sequences/create", state: value ? { editSequence: value } : null }]}><CreateSequencePage /></MemoryRouter>); }
beforeEach(() => { sessionStorage.clear(); localStorage.clear(); auth.user = { id: "owner" }; vi.clearAllMocks(); businessLinksApi.get.mockResolvedValue({ data: null }); sequencesApi.listMine.mockResolvedValue({ data: [] }); sequencesApi.preflight.mockResolvedValue({ review: { affected: 0, unsupported: [] } }); });
afterEach(cleanup);
test("new sequence loads the complete server kit without relying on local storage", async () => {
  businessLinksApi.get.mockResolvedValue({ data: { businessType: "__all__", logoUrl: "https://example.com/logo.png", whatsappUrl: "https://wa.me/919876543210", actionLinks: [{ name: "Our catalogue", url: "https://example.com/catalogue" }] } });
  mount(null);
  expect(await screen.findByDisplayValue("https://wa.me/919876543210")).toBeInTheDocument();
  expect(await screen.findByAltText("Company logo")).toHaveAttribute("src", "https://example.com/logo.png");
  expect(screen.getByRole("checkbox", { name: /Our catalogue/ })).toBeChecked();
});
test("type-specific defaults load only for that type and clear when choosing the shared scope", async () => {
  businessLinksApi.get.mockImplementation(async type => ({ data: type === "B2C" ? { businessType: "B2C", logoUrl: "https://example.com/type-logo.png", whatsappUrl: "https://wa.me/919876543210", actionLinks: [{ name: "Type catalogue", url: "https://example.com/type" }] } : null }));
  mount(null);
  await waitFor(() => expect(businessLinksApi.get).toHaveBeenCalledWith(""));
  expect(screen.queryByAltText("Company logo")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Choose type" }));
  fireEvent.click(await screen.findByRole("button", { name: "B2C" }));
  expect(await screen.findByDisplayValue("https://wa.me/919876543210")).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: /Type catalogue/ })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "B2C" }));
  fireEvent.click(screen.getByRole("button", { name: "Choose type" }));
  await waitFor(() => expect(screen.queryByAltText("Company logo")).not.toBeInTheDocument());
  expect(screen.queryByDisplayValue("https://wa.me/919876543210")).not.toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: /Type catalogue/ })).not.toBeChecked();
});

test("missing logo in an edit or recovered draft fetches the saved business logo", async () => {
  businessLinksApi.get.mockResolvedValue({ data: { logoUrl: "https://example.com/business-logo.png" } });
  sessionStorage.setItem(sequenceDraftKey("owner", "seq"), JSON.stringify({ version: 1, form: {}, content: "<p>Draft</p>", brand: "" }));
  mount();
  expect(await screen.findByAltText("Company logo")).toHaveAttribute("src", "https://example.com/business-logo.png");
});

test("explicitly removed logo remains removed after refresh", async () => {
  businessLinksApi.get.mockResolvedValue({ data: { logoUrl: "https://example.com/business-logo.png" } });
  const view = mount();
  await screen.findByAltText("Company logo");
  fireEvent.click(screen.getByRole("button", { name: "Remove logo" }));
  fireEvent(window, new Event("beforeunload")); view.unmount(); mount();
  await waitFor(() => expect(businessLinksApi.get).toHaveBeenCalledTimes(2));
  expect(screen.queryByAltText("Company logo")).not.toBeInTheDocument();
});

test("existing sequence logo is preserved over the business default", async () => {
  businessLinksApi.get.mockResolvedValue({ data: { logoUrl: "https://example.com/business-logo.png" } });
  mount({ ...sequence, brand: { logoUrl: "https://example.com/custom.png" } });
  await waitFor(() => expect(businessLinksApi.get).toHaveBeenCalled());
  expect(screen.getByAltText("Company logo")).toHaveAttribute("src", "https://example.com/custom.png");
});
test("saved backend CTA label and URL populate options, selection and save payload", async () => {
  sequencesApi.updateMine.mockResolvedValue({ success: true });
  mount();
  expect(screen.getByRole("checkbox", { name: /Instagram/ })).toBeChecked();
  expect(screen.getByRole("button", { name: "Remove Instagram" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Update Sequence" }));
  await waitFor(() => expect(sequencesApi.updateMine).toHaveBeenCalled());
  expect(sequencesApi.updateMine.mock.calls[0][1].actionLinks.links[0]).toMatchObject({ name: "Instagram", url: "https://instagram.com/example" });
  expect(readSequenceDraft(sequenceDraftKey("owner", "seq"))).toBeNull();
});
test("refresh recovers unsaved content, CTA text and form values scoped to user and sequence", async () => {
  const view = mount();
  const subject = screen.getByDisplayValue("Hello");
  fireEvent.change(subject, { target: { value: "Unsaved subject" } });
  const editor = document.querySelector('[contenteditable="true"]');
  editor.innerHTML = "<p>Unsaved body</p>"; fireEvent.input(editor);
  fireEvent.change(screen.getByPlaceholderText("e.g. View Collection"), { target: { value: "Unfinished CTA" } });
  fireEvent(window, new Event("beforeunload")); view.unmount();
  mount();
  expect(screen.getByDisplayValue("Unsaved subject")).toBeInTheDocument();
  expect(screen.getByDisplayValue("Unfinished CTA")).toBeInTheDocument();
  expect(document.querySelector('[contenteditable="true"]').innerHTML).toContain("Unsaved body");
  cleanup(); auth.user = { id: "other-owner" }; mount();
  expect(screen.getByDisplayValue("Hello")).toBeInTheDocument();
  expect(screen.queryByDisplayValue("Unsaved subject")).not.toBeInTheDocument();
});
test("failed save retains draft and pending save cannot be submitted twice", async () => {
  let reject;
  sequencesApi.updateMine.mockImplementation(() => new Promise((_resolve, rejectFn) => { reject = rejectFn; }));
  mount();
  fireEvent.change(screen.getByDisplayValue("Hello"), { target: { value: "Keep this draft" } });
  const form = document.querySelector(".sequence-create-card");
  fireEvent.submit(form); fireEvent.submit(form);
  expect(sequencesApi.updateMine).toHaveBeenCalledTimes(1);
  reject(new Error("Save failed"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Save failed");
  fireEvent(window, new Event("beforeunload"));
  expect(readSequenceDraft(sequenceDraftKey("owner", "seq")).form.subject).toBe("Keep this draft");
});

test("a new sequence draft survives refresh without leaking into an existing sequence", async () => {
  const view = mount(null);
  const subject = document.querySelector('input[placeholder*="subject" i]');
  expect(subject).toBeTruthy();
  fireEvent.change(subject, { target: { value: "New unsaved sequence" } });
  fireEvent(window, new Event("beforeunload")); view.unmount();
  mount(null);
  expect(screen.getByDisplayValue("New unsaved sequence")).toBeInTheDocument();
  cleanup(); mount();
  expect(screen.getByDisplayValue("Hello")).toBeInTheDocument();
  expect(screen.queryByDisplayValue("New unsaved sequence")).not.toBeInTheDocument();
});
