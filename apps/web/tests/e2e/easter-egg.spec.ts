import { expect, type Page, test } from "@playwright/test";

const ROLE =
  "I am currently a member of the healthcare AI team at AWS, where it's always Day 1.";

interface Line {
  left: number;
  right: number;
  y: number;
}

/** The lines the role is laid out on, from top to bottom. */
function findLines(page: Page): Promise<Line[]> {
  return page.locator(".scratch-role").evaluate((role) => {
    const lines = new Map<number, Line>();
    for (const box of role.getClientRects()) {
      const top = Math.round(box.top);
      const line = lines.get(top);
      lines.set(top, {
        left: Math.min(line?.left ?? box.left, box.left),
        right: Math.max(line?.right ?? box.right, box.right),
        y: box.top + box.height / 2,
      });
    }
    return [...lines.values()];
  });
}

/** Back and forth along a line, wavering a little, as a hand would. */
async function rub(page: Page, { left, right, y }: Line, times: number) {
  for (let time = 0; time < times; time += 1) {
    const waver = ((time % 3) - 1) * 6;
    await page.mouse.move(left - 5, y + waver, { steps: 12 });
    await page.mouse.move(right + 5, y + waver, { steps: 12 });
  }
}

test("the sentence scratches off, line by line, to show the role", async ({
  page,
}) => {
  await page.goto("/");
  const sentence = page.locator(".scratch-sentence");
  await expect(sentence).toHaveAttribute("data-state", "covered");
  // The intro slides in as it appears; wait for it to settle.
  await page.waitForTimeout(1200);

  const lines = await findLines(page);
  expect(lines.length).toBeGreaterThan(1);

  // However well one line is rubbed, the others stay covered.
  const last = lines.pop() as Line;
  for (const line of lines) {
    await rub(page, line, 10);
  }
  await expect(sentence).toHaveAttribute("data-state", "covered");

  await rub(page, last, 10);
  await expect(sentence).toHaveAttribute("data-state", "revealed");
  await expect(page.locator(".scratch-canvas")).toHaveCSS("opacity", "0");
});

test("confetti goes up once the role is revealed, then clears", async ({
  page,
}) => {
  await page.goto("/");
  const sentence = page.locator(".scratch-sentence");
  await expect(sentence).toHaveAttribute("data-state", "covered");

  // From the keyboard, where there are no crumbs to mistake for confetti, and
  // watched for from before it starts: it is gone in a couple of seconds.
  const confetti = page.locator(".flecks").waitFor({ state: "attached" });
  await page
    .getByRole("button", { name: "Scratch off my current role" })
    .press("Enter");
  await confetti;
  await expect(sentence).toHaveAttribute("data-state", "revealed");
  await expect(page.locator(".flecks")).toHaveCount(0, { timeout: 15_000 });
});

test("without motion, the role is revealed without confetti", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const sentence = page.locator(".scratch-sentence");
  await expect(sentence).toHaveAttribute("data-state", "covered");

  await page
    .getByRole("button", { name: "Scratch off my current role" })
    .press("Enter");
  await expect(sentence).toHaveAttribute("data-state", "revealed");
  await expect(page.locator(".flecks")).toHaveCount(0);
});

test("the role is in the page for those who cannot scratch", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page.locator("section").first()).toContainText(ROLE);
  await expect(
    page.getByRole("button", { name: "Scratch off my current role" })
  ).toBeAttached();
});
