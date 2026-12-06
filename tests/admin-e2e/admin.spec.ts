import { expect, test } from "@playwright/test";
const id = "019a4500-0000-7000-8000-000000000001";
const now = "2026-11-05T12:00:00Z";
test.beforeEach(async ({ page }) => {
  let name = "Database owner", status = "Pending";
  await page.route("**/api/v1/admin/**", async route => {
    const url = new URL(route.request().url());
    const [, kind, selected] = url.pathname.split("/admin/")[1].match(/^([\w-]+)(?:\/([^/]+))?(?:\/(\w+))?$/)!;
    if (kind === "template-sets") return route.fulfill({json:{items:[],totalItems:0}});
    if (route.request().method() === "PUT") {
      const body = route.request().postDataJSON();
      if (kind === "users") name = body.name;
      else status = body.status;
      return route.fulfill({ status: 204 });
    }
    if (selected === "missing") return route.fulfill({ status: 404 });
    const common = { id, name: kind === "users" ? name : "Database menu", email: "owner@example.com", restaurant: "Database restaurant", status: kind === "orders" ? status : "Active", type: "Menu", quantity: 200, total: 125, updatedAt: now, createdAt: now };
    if (!selected) {
      expect(url.searchParams.get("limit")).toBe("25");
      return route.fulfill({ json: { items: url.searchParams.get("q") === "missing" ? [] : [common], totalItems: 30 } });
    }
    const detail = kind === "users" ? { ...common, lastSignInAt: now, role: "USER" }
      : kind === "orders" ? { ...common, customerName: name, phone: "", placedAt: now, shippingAddress: ["Database address"], billingAddress: [], items: [], subtotal: 100, shipping: 10, tax: 15, payment: { status: "Paid", method: "Visa", reference: "ref" }, delivery: { method: "Standard", estimate: "Nov 10", carrier: "Courier", tracking: "TRACK" }, notes: "" }
      : { ...common, setId:id,setName:"Database restaurant",stationeryType:"dine-in-menu",displayOrder:0,description: "Stored description", style: "Modern", palette: "Warm", tags: [], author: "Studio", version: 2, pages: 1, widthMm: 210, heightMm: 297, orientation: "Portrait", bleedMm: 3, fonts: ["DM Sans"], usageCount: 1, documentId: id, owner: { id, name, email: common.email, restaurant: common.restaurant }, template: { id, name: "Database menu" } };
    return route.fulfill({ json: detail });
  });
});
for (const kind of ["users", "orders", "templates", "designs"]) {
  test(`reads ${kind} search and details through the API`, async ({ page }) => {
    await page.goto(`/${kind}`);
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await page.locator("tbody tr a").last().click();
    await expect(page).toHaveURL(new RegExp(`/${kind}/${id}$`));
    await expect(page.getByRole("heading", { name: kind === "users" ? "Database owner" : kind === "orders" ? `Order #${id}` : "Database menu", exact: true })).toBeVisible();
    await page.reload();
    await expect(page.locator(".page-error")).toHaveCount(0);
  });
}
test("persists user edits and order status using API mutations", async ({ page }) => {
  await page.goto(`/users/${id}`);
  await page.getByLabel("Full name", { exact: true }).fill("Updated owner");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("User details saved");
  await expect(page.getByRole("heading", { name: "Updated owner", exact: true })).toBeVisible();
  await page.goto(`/orders/${id}`);
  await page.getByLabel("Update status", { exact: true }).selectOption("Shipped");
  await page.getByRole("button", { name: "Save status" }).click();
  await expect(page.getByRole("status")).toContainText("Order status saved");
  await expect(page.locator(".page-heading .badge")).toHaveText("Shipped");
});
test("shows missing details and API access failures", async ({ page }) => {
  await page.goto("/users/missing");
  await expect(page.getByRole("heading", { name: "User not found.", exact: true })).toBeVisible();
  await page.route("**/api/v1/admin/users?**", route => route.fulfill({ status: 403 }));
  await page.goto("/users");
  await expect(page.getByRole("alert")).toBeVisible();
});
test("imports a template package from the templates list", async ({ page }) => {
  let uploads = 0;
  await page.route("**/api/v1/admin/templates/import", async route => {
    uploads++;
    expect(route.request().method()).toBe("POST");
    expect(route.request().headers()["content-type"]).toContain("multipart/form-data");
    if (uploads === 1) return route.fulfill({ status: 201, json: { id, name: "Galaxy Duo post", revision: 1, created: true, importKey: "tiny-planet-tea/social-post-galaxy-duo" } });
    return route.fulfill({ status: 400, json: { message: "template package: manifest.json is missing" } });
  });
  await page.goto("/templates");
  const file = { name: "tiny-planet-tea--social-post-galaxy-duo.zip", mimeType: "application/zip", buffer: Buffer.from("PK\x03\x04") };
  await page.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByRole("status").filter({ hasText: "Imported" })).toContainText("Imported “Galaxy Duo post” as a draft.");
  await page.getByRole("link", { name: "View template", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/templates/${id}$`));
  await page.goto("/templates");
  await page.locator('input[type="file"]').setInputFiles(file);
  await expect(page.getByRole("alert")).toContainText("Template package: manifest.json is missing.");
});

test("imports multiple ZIPs sequentially, continues after failure, and allows reselecting files", async ({ page }) => {
  const uploads: string[] = [];
  let searches = 0;
  let releaseFirst!: () => void;
  const firstUpload = new Promise<void>(resolve => { releaseFirst = resolve; });
  await page.route("**/api/v1/admin/templates?**", route => {
    searches++;
    return route.fulfill({ json: { items: [], totalItems: 0 } });
  });
  await page.route("**/api/v1/admin/templates/import", async route => {
    const body = route.request().postDataBuffer()!.toString();
    const name = /filename="([^"]+)"/.exec(body)![1]!;
    uploads.push(name);
    if (uploads.length === 1) await firstUpload;
    if (name === "invalid.zip") {
      return route.fulfill({ status: 400, json: { message: "template package: manifest.json is missing" } });
    }
    return route.fulfill({ status: 201, json: {
      id, setId: id, name: name === "first.zip" ? "First menu" : "Last menu",
      revision: name === "first.zip" ? 1 : 2, created: name === "first.zip",
      importKey: `test/${name}`,
    } });
  });
  await page.goto("/templates");
  await expect(page.getByRole("status").filter({ hasText: "results on this page" })).toBeVisible();
  const files = ["first.zip", "invalid.zip", "last.zip"].map(name => ({
    name, mimeType: "application/zip", buffer: Buffer.from("PK\x03\x04"),
  }));
  const input = page.locator('input[type="file"]');
  await input.setInputFiles(files);
  await expect(page.getByRole("status").filter({ hasText: "Importing 1 of 3" })).toContainText("first.zip");
  await expect(page.getByRole("button", { name: "Importing…" })).toBeDisabled();
  expect(uploads).toEqual(["first.zip"]);
  expect(searches).toBe(1);
  releaseFirst();
  await expect(page.getByRole("status").filter({ hasText: "Import complete" })).toHaveText("Import complete: 2 succeeded, 1 failed.");
  expect(uploads).toEqual(["first.zip", "invalid.zip", "last.zip"]);
  await expect(page.getByRole("status").filter({ hasText: "Imported “First menu”" })).toContainText("first.zip");
  await expect(page.getByRole("status").filter({ hasText: "Updated “Last menu”" })).toContainText("to revision 2");
  await expect(page.getByRole("alert")).toContainText("invalid.zip");
  await expect(page.getByRole("alert")).toContainText("Template package: manifest.json is missing.");
  await expect(page.getByRole("link", { name: "View template set", exact: true })).toHaveCount(2);
  await expect.poll(() => searches).toBe(2);
  await expect(page.getByRole("button", { name: "Import templates", exact: true })).toBeEnabled();
  await input.setInputFiles(files);
  await expect.poll(() => uploads.length).toBe(6);
  await expect(page.getByRole("status").filter({ hasText: "Import complete" })).toHaveText("Import complete: 2 succeeded, 1 failed.");
  await expect(page.locator(".admin-import-result")).toHaveCount(3);
});
