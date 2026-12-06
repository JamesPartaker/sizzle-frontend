import { expect, test } from "@playwright/test";

for (const kind of ["templates", "designs"] as const) {
test(`${kind} list shows revision previews and falls back for missing images`, async ({ page }) => {
  const requests: string[] = [];
  await page.route(`**/api/v1/admin/${kind}?**`, route => route.fulfill({ json: {
    items: [
      { id: "menu", name: "Dinner menu", revision: 3 },
      { id: "missing", name: "Missing image", revision: 1 },
      { id: "empty", name: "Empty template", revision: 0 },
    ].map(row => ({ ...row, status: "Draft", type: "Menu", updatedAt: "2026-12-01T12:00:00Z" })),
    totalItems: 3,
  } }));
  await page.route(`**/api/v1/${kind}/**/thumbnail?width=160`, route => {
    requests.push(route.request().url());
    return route.request().url().includes("/missing/")
      ? route.fulfill({ status: 404 })
      : route.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="140"><rect width="100" height="140" fill="coral" /></svg>' });
  });
  await page.goto(`/${kind}`);
  const image = page.getByRole("img", { name: "Preview of Dinner menu", exact: true });
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole("img", { name: "Preview of Missing image", exact: true })).toHaveCount(0);
  await expect(page.locator(".admin-record-thumbnail svg")).toHaveCount(2);
  expect(requests.some(url => url.includes("/menu/revisions/3/"))).toBe(true);
  expect(requests.some(url => url.includes("/empty/"))).toBe(false);
  await page.getByRole("link", { name: `View ${kind === "templates" ? "template" : "design"} Dinner menu`, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/${kind}/menu$`));
});

}

for (const kind of ["templates", "designs"] as const) {
  test(`${kind} details displays the current revision preview and a missing-image fallback`, async ({ page }) => {
    await page.route(`**/api/v1/admin/${kind}/menu`, route => route.fulfill({ json: {
      id: "menu", name: "Dinner menu", revision: 3, version: 99,
      status: "Draft", type: "Menu", description: "Dinner collection", pages: 1,
      createdAt: "2026-12-01T12:00:00Z", updatedAt: "2026-12-01T12:00:00Z",
      tags: [], fonts: [], usageCount: 0, widthMm: 210, heightMm: 297,
      orientation: "Portrait", documentId: "menu", template: { id: "template", name: "Original" },
      owner: { id: "owner", name: "Owner", email: "owner@example.com", restaurant: "Restaurant" },
    } }));
    await page.route(`**/api/v1/${kind}/menu/revisions/3/thumbnail?width=640`, route => route.fulfill({
      contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="210" height="297"><rect width="210" height="297" fill="coral" /></svg>',
    }));
    await page.goto(`/${kind}/menu`);
    const preview = page.locator(".admin-record-preview");
    const image = preview.getByRole("img", { name: "Preview of Dinner menu", exact: true });
    await expect(image).toBeVisible();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(image).toHaveAttribute("src", /\/revisions\/3\/thumbnail\?width=640$/);
    await expect(preview.locator("a")).toHaveCount(0);
    await page.route(`**/api/v1/${kind}/menu/revisions/3/thumbnail?width=640`, route => route.fulfill({ status: 404 }));
    await page.reload();
    await expect(preview.getByText("Preview unavailable", { exact: true })).toBeVisible();
  });
}
