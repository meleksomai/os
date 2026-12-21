import { expect, test } from "@playwright/test";

const LATER_YEAR = 2040;

test("the footer year is part of the built HTML", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/");

  await expect(page.getByRole("contentinfo")).toContainText(
    `© ${new Date().getFullYear()} Melek Somai. All rights reserved.`
  );
  await context.close();
});

test("a visit in a later year hydrates without a mismatch", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.clock.setFixedTime(new Date(LATER_YEAR, 5, 1));

  await page.goto("/", { waitUntil: "networkidle" });

  // React reports a hydration mismatch as an uncaught page error.
  expect(pageErrors).toEqual([]);
});
