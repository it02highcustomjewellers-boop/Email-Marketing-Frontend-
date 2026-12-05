import { render, fireEvent } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import LinkBrandIcon from "./LinkBrandIcon";

describe("link brand icons", () => {
  it("requests only the website origin and falls back when icons are unavailable", () => {
    const { container } = render(<LinkBrandIcon url="https://www.canva.com/private?token=secret" />);
    let image = container.querySelector("img");
    expect(image.getAttribute("src")).toBe("https://www.canva.com/favicon.ico");
    expect(image.getAttribute("referrerpolicy")).toBe("no-referrer");
    fireEvent.error(image);
    image = container.querySelector("img");
    expect(image.getAttribute("src")).toBe("https://www.canva.com/apple-touch-icon.png");
    fireEvent.error(image);
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).not.toBeNull();
  });
  it("resets the favicon fallback when the destination changes", () => {
    const { container, rerender } = render(<LinkBrandIcon url="https://example.com/" />);
    fireEvent.error(container.querySelector("img"));
    rerender(<LinkBrandIcon url="https://canva.com/" />);
    expect(container.querySelector("img").getAttribute("src")).toBe("https://canva.com/favicon.ico");
  });
  it("shows the supplied fallback after a website has no icon", () => {
    const OwnIcon = ({ size }) => <img src="/favicon-32x32.png" width={size} alt="" />;
    const { container } = render(<LinkBrandIcon url="https://example.com" fallback={OwnIcon} />);
    fireEvent.error(container.querySelector("img"));
    fireEvent.error(container.querySelector("img"));
    expect(container.querySelector("img").getAttribute("src")).toBe("/favicon-32x32.png");
  });
});
