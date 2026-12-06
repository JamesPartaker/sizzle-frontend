import { expect, test } from "@playwright/test";

test("searches sets once, filters by stationery and explores siblings", async ({
  page,
}, testInfo) => {
  await page.goto("/templates");
  const search = page.getByRole("searchbox", {
    name: "Search template sets",
    exact: true,
  });
  await search.fill("after");
  await page
    .getByLabel("Stationery type", { exact: true })
    .selectOption("loyalty-card");
  const cards = page.locator(".template-set-card");
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText("After Hours");
  await expect(cards.first()).toContainText("1 loyalty card template");
  await expect(cards.first().locator(".set-count")).toContainText("2 templates");
  await cards
    .first()
    .getByRole("button", { name: "Next preview for After Hours" })
    .click();
  await expect(
    cards.first().getByRole("button", { name: "Show After Hours — Loyalty card", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await cards
    .first()
    .getByRole("button", { name: "Explore set", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".set-selected-details")).toContainText(
    "Loyalty card",
  );
  await expect(dialog.locator(".set-sibling")).toHaveCount(2);
  await dialog
    .locator(".set-sibling")
    .filter({ hasText: "Drink menu" })
    .click();
  await expect(dialog.locator(".set-selected-details")).toContainText(
    "After Hours",
  );
  await expect(dialog.locator(".set-sibling[aria-pressed=true]")).toContainText(
    "Drink menu",
  );
  await expect(dialog).toContainText("A little mystery. A lot of character.");
  const bounds = await dialog.boundingBox();
  expect(bounds!.y).toBeGreaterThanOrEqual(0);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(
    page.viewportSize()!.height + 1,
  );
  await page.screenshot({ path: testInfo.outputPath("set-modal.png") });
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(search).toHaveValue("after");
  await expect(cards).toHaveCount(1);
  await cards
    .first()
    .getByRole("button", { name: "Explore set", exact: true })
    .click();
  await dialog
    .getByRole("button", { name: "Use this template", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(page.getByRole("dialog")).toContainText(
    "After Hours — Loyalty card — new design",
  );
});

test("offers every catalogue type, shows empty sets state and overview thumbnails", async ({
  page,
}, testInfo) => {
  await page.goto("/templates");
  const type = page.getByLabel("Stationery type", { exact: true });
  await expect(type.locator("option")).toHaveCount(57);
  await type.selectOption("cup-sleeve");
  await expect(
    page.getByText("No template sets found.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Reset filters" }).first().click();
  const card = page.locator(".template-set-card").first();
  await expect(card).toBeVisible();
  await card
    .getByRole("button", {
      name: "Show Sunday Table — Loyalty card",
      exact: true,
    })
    .click();
  await expect(
    card.getByRole("button", { name: "Show Sunday Table — Loyalty card", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await card
    .getByRole("button", {
      name: "Sunday Table collection overview",
      exact: true,
    })
    .click();
  await expect(
    card.getByRole("button", { name: "Sunday Table collection overview", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.screenshot({
    path: testInfo.outputPath("set-results.png"),
    fullPage: true,
  });
});
