import { expect, test } from "@playwright/test";
test.skip(
  process.env.VITE_DATA_SOURCE !== "api",
  "Run with VITE_DATA_SOURCE=api VITE_AUTH_SOURCE=api",
);
test("live set browsing uses the display cover, full siblings and page-specific previews", async ({
  page,
}) => {
  const id = "019a4500-0000-7000-8000-000000000001",
    second = "019a4500-0000-7000-8000-000000000002";
  const group = {
    id,
    key: "planet-tea",
    name: "Planet Tea",
    description: "A coordinated bubble tea collection",
    category: "Tea shop",
    cuisine: "Taiwanese",
    style: "Playful",

    tags: ["Space"],
    status: "PUBLISHED",
    displayImageUrl: "/api/v1/document-library/cover",
    featuredTemplateId: id,
  };
  const child = {
    id,
    name: "Tea loyalty card",
    description: "Collect your stamps",
    stationeryType: "loyalty-card",
    revision: 2,
    status: "PUBLISHED",
    displayOrder: 0,
    details: { pages: 2, widthMm: 88.9, heightMm: 50.8 },
  };
  const thumbnails: string[] = [];
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url()),
      path = url.pathname;
    if (
      path.includes("/thumbnail") ||
      path.endsWith("/document-library/cover")
    ) {
      if (path.includes("/thumbnail")) thumbnails.push(url.href);
      return route.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="180"><rect width="300" height="180" fill="#cfc0e9"/><text x="20" y="90">Planet Tea</text></svg>',
      });
    }
    let json: unknown = [];
    if (path.endsWith("/me"))
      json = {
        UserId: id,
        EmailAddress: "owner@example.test",
        WorkspaceId: id,
        Role: "USER",
        Name: "Owner",
        Restaurant: "My restaurant",
        Status: "Active",
      };
    else if (path.endsWith("/template-sets"))
      json = {
        totalItems: 1,
        items: [
          {
            ...group,
            templateCount: 2,
            matchingTemplateCount: 1,
            stationeryTypes: ["loyalty-card", "social-post"],
            previews: [child],
          },
        ],
      };
    else if (path.endsWith(`/template-sets/${id}`))
      json = {
        ...group,
        templates: [
          child,
          {
            ...child,
            id: second,
            name: "Tea social post",
            stationeryType: "social-post",
            details: { pages: 1, widthPx: 1080, heightPx: 1350 },
          },
        ],
      };
    else if (path.endsWith("/preview-pages"))
      json = [
        { id: "front", name: "Front" },
        { id: "back", name: "Back" },
      ];
    else if (path.endsWith("/assets/storage"))
      json = { limit_bytes: 1000, used_bytes: 0, reserved_bytes: 0 };
    else if (path.endsWith("/assets")) json = { assets: [] };
    await route.fulfill({ json });
  });
  await page.goto("/templates");
  await page
    .getByLabel("Stationery type", { exact: true })
    .selectOption("loyalty-card");
  const card = page.locator(".template-set-card");
  await expect(card).toHaveCount(1);
  await expect(card.locator(".set-card-image>img")).toHaveAttribute(
    "src",
    /localhost:1323\/api\/v1\/document-library\/cover$/,
  );
  await card.getByRole("button", { name: "Explore set", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".set-selected-details")).toContainText(
    "88.9 × 50.8 mm",
  );
  await dialog.getByLabel("Page / side").selectOption("back");
  await expect(dialog.locator(".set-featured-stage>img")).toHaveAttribute(
    "src",
    /pageId=back/,
  );
  await dialog
    .locator(".set-sibling")
    .filter({ hasText: "Tea social post" })
    .click();
  await expect(dialog.locator(".set-selected-details")).toContainText(
    "1080 × 1350 px · Digital",
  );
  await expect(dialog.locator(".set-featured-stage>img")).not.toHaveAttribute(
    "src",
    /pageId=back/,
  );
  expect(thumbnails.some((url) => url.includes("width=1200"))).toBe(true);
});
