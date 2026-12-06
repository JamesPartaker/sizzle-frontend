import { expect, test } from "@playwright/test";

for (const kind of ["templates", "template-sets", "users", "orders"]) {
test(`${kind}: updates status in place and allows retry after errors`, async ({ page }) => {
  const isSet = kind === "template-sets";
  const initial = kind === "users" ? "Active" : kind === "orders" ? "Pending" : "Draft";
  const updated = kind === "users" ? "Suspended" : kind === "orders" ? "Shipped" : "Published";
  const retried = kind === "users" ? "Active" : kind === "orders" ? "Delivered" : "Archived";
  const label = (value: string) => isSet ? value.toUpperCase() : value;
  const rows = [1, 2].map(n => ({ id: `019a4500-0000-7000-8000-00000000000${n}`, name: `Menu ${n}`, key: `menu-${n}`, description: "", category: "", cuisine: "", style: "", tags: [], displayImageUrl: "", featuredTemplateId: "", templateCount: 0, matchingTemplateCount: 0, stationeryTypes: [], previews: [], status: label(initial), type: "Menu", updatedAt: "2026-12-01T12:00:00Z" }));
  let fail = false;
  let searches = 0;
  await page.route(`**/api/v1/admin/${kind}**`, async route => {
    if (route.request().method() === "PUT") {
      const { ids = [route.request().url().split("/").at(-2)], status } = route.request().postDataJSON();
      expect(ids.length).toBeGreaterThan(0);
      if (fail) return route.fulfill({ status: 500 });
      rows.forEach(row => { if (ids.includes(row.id)) row.status = label(status[0] + status.slice(1).toLowerCase()); });
      return route.fulfill({ status: 204 });
    }
    searches++;
    return route.fulfill({ json: { items: searches > 1 ? [...rows].reverse() : rows, totalItems: 30 } });
  });
  await page.goto(`/${kind}`);
  await page.getByLabel("Status for Menu 2", { exact: true }).selectOption(label(updated));
  await expect(page.getByLabel("Status for Menu 2", { exact: true })).toHaveValue(label(updated));
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByLabel("Bulk template status")).toHaveCount(0);
  fail = true;
  await page.getByLabel("Status for Menu 2", { exact: true }).selectOption(label(retried));
  await expect(page.getByRole("alert")).toContainText("Request failed");
  await expect(page.getByLabel("Status for Menu 2", { exact: true })).toHaveValue(label(updated));
  fail = false;
  await page.getByLabel("Status for Menu 2", { exact: true }).selectOption(label(retried));
  await expect(page.getByLabel("Status for Menu 2", { exact: true })).toHaveValue(label(retried));
  await expect(page.getByLabel("Status for Menu 1", { exact: true })).toHaveValue(label(initial));
  await expect(page.locator("tbody tr .admin-record strong")).toHaveText(["Menu 1", "Menu 2"]);
  expect(searches).toBe(1);
});

}
