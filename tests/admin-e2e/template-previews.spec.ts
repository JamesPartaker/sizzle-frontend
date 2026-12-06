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
