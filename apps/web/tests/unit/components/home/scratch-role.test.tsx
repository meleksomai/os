import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ScratchRole } from "@/components/home/scratch-role";

const ROLE =
  "a member of the healthcare AI team at AWS, where it's always Day 1.";

describe("ScratchRole", () => {
  beforeEach(() => {
    // jsdom has no canvas: the sentence stays as the server sent it.
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  });

  it("reads out the role, and not the sentence that covers it", () => {
    const { container } = render(<ScratchRole>I am currently</ScratchRole>);

    expect(screen.getByText(ROLE)).toHaveClass("sr-only");
    expect(container.querySelector(".scratch-cover")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
  });

  it("shows screen readers and eyes the same role", () => {
    const { container } = render(<ScratchRole>I am currently</ScratchRole>);

    expect(container.querySelector(".scratch-role")?.textContent).toBe(ROLE);
  });

  it("lets a keyboard scratch it all off at once", () => {
    const { container } = render(<ScratchRole>I am currently</ScratchRole>);
    const sentence = container.querySelector(".scratch-sentence");
    expect(sentence).toHaveAttribute("data-state", "printed");

    fireEvent.click(
      screen.getByRole("button", { name: "Scratch off my current role" })
    );

    expect(sentence).toHaveAttribute("data-state", "revealed");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
