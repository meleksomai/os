import { expect, test } from "@playwright/test";

const LATER_YEAR = 2040;

test("the footer shows the current year to a visitor of an older build", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.clock.setFixedTime(new Date(LATER_YEAR, 5, 1));

  await page.goto("/");

  await expect(page.getByRole("contentinfo")).toContainText(
    `© ${LATER_YEAR} Melek Somai. All rights reserved.`
  );
  // React reports a hydration mismatch as an uncaught page error.
  expect(pageErrors).toEqual([]);
});

test("the footer year is in the HTML, without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto("/");

  await expect(page.getByRole("contentinfo")).toContainText(
    `© ${new Date().getFullYear()} Melek Somai. All rights reserved.`
  );
  await context.close();
});
