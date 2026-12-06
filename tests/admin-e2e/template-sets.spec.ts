import { expect, test } from "@playwright/test";

test("template ordering and individual statuses stay local until saved", async ({ page }) => {
  const id = "019a4500-0000-7000-8000-000000000001";
  const templates = ["Menu", "Drinks", "Takeaway"].map((name, index) => ({
    id: `template-${index}`, name, description: "", stationeryType: "menu",
    revision: 0, status: "DRAFT", displayOrder: index * 10, details: {},
  }));
  const writes: { id: string; displayOrder: number; status: string }[] = [];
  await page.route(/\/api\/v1\/admin\/template-sets\/[^?]+$/, async route => {
    if (route.request().method() === "PUT") return route.fulfill({ json: { id } });
    return route.fulfill({ json: {
      id, key: "tea", name: "Tea", description: "", category: "Tea shop",
      cuisine: "", style: "", tags: [], status: "DRAFT", displayImageUrl: "",
      featuredTemplateId: "", templates: [...templates].sort((a, b) => a.displayOrder - b.displayOrder),
    } });
  });
  await page.route(/\/api\/v1\/admin\/templates\/[^/]+\/catalogue$/, async route => {
    const templateId = route.request().url().split("/").at(-2)!;
    const body = route.request().postDataJSON();
    writes.push({ id: templateId, displayOrder: body.displayOrder, status: body.status });
    Object.assign(templates.find(t => t.id === templateId)!, { displayOrder: body.displayOrder, status: body.status });
    return route.fulfill({ json: {} });
  });
  await page.goto(`/template-sets/${id}`);
  const rows = page.locator("tbody tr");
  await expect(rows.first()).toContainText("Menu");
  await expect(page.getByRole("columnheader", { name: "Order", exact: true })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Status", exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Status for Takeaway", exact: true }).selectOption("ARCHIVED");
  await expect(page.getByRole("button", { name: /^Move .* (up|down)$/ })).toHaveCount(0);
  let dataTransfer = await page.evaluateHandle(() => new DataTransfer());
  const handle = page.getByRole("button", { name: "Drag Takeaway to reorder", exact: true });
  await handle.dispatchEvent("dragstart", { dataTransfer });
  const firstBounds = (await rows.first().boundingBox())!;
  await rows.first().dispatchEvent("dragover", { dataTransfer, clientY: firstBounds.y + 1 });
  await expect(rows.first()).toHaveClass(/drop-before/);
  expect(await rows.first().locator("td").first().evaluate(cell => getComputedStyle(cell, "::after").height)).toBe("3px");
  expect(writes).toEqual([]);
  await rows.first().dispatchEvent("drop", { dataTransfer, clientY: firstBounds.y + 1 });
  await handle.dispatchEvent("dragend", { dataTransfer });
  await expect(page.locator(".drop-before, .drop-after")).toHaveCount(0);
  await expect(rows.first()).toContainText("Takeaway");
  await expect(page.getByRole("status")).toContainText("unsaved changes");
  expect(writes).toEqual([]);
  await page.reload();
  await expect(rows.first()).toContainText("Menu");
  await expect(page.getByRole("combobox", { name: "Status for Takeaway", exact: true })).toHaveValue("DRAFT");
  await page.getByRole("combobox", { name: "Status for Menu", exact: true }).selectOption("PUBLISHED");
  dataTransfer = await page.evaluateHandle(() => new DataTransfer());
  const menuHandle = page.getByRole("button", { name: "Drag Menu to reorder", exact: true });
  await menuHandle.dispatchEvent("dragstart", { dataTransfer });
  const lastBounds = (await rows.last().boundingBox())!;
  await rows.last().dispatchEvent("dragover", { dataTransfer, clientY: lastBounds.y + lastBounds.height - 1 });
  await expect(rows.last()).toHaveClass(/drop-after/);
  await menuHandle.dispatchEvent("dragend", { dataTransfer });
  await expect(page.locator(".drop-before, .drop-after")).toHaveCount(0);
  const secondBounds = (await rows.nth(1).boundingBox())!;
  await menuHandle.dragTo(rows.nth(1), { targetPosition: { x: 10, y: secondBounds.height - 1 } });
  await expect(rows.first()).toContainText("Drinks");
  expect(writes).toEqual([]);
  await page.getByRole("button", { name: "Save template set", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Template set saved.");
  expect(writes).toEqual([
    { id: "template-1", displayOrder: 0, status: "DRAFT" },
    { id: "template-0", displayOrder: 1, status: "PUBLISHED" },
    { id: "template-2", displayOrder: 2, status: "DRAFT" },
  ]);
  await page.reload();
  await expect(rows.first()).toContainText("Drinks");
  await expect(rows.nth(1)).toContainText("Menu");
  await expect(page.getByRole("combobox", { name: "Status for Menu", exact: true })).toHaveValue("PUBLISHED");
  await page.getByRole("combobox", { name: "Status for Drinks", exact: true }).selectOption("ARCHIVED");
  await expect(page.getByRole("status")).toContainText("unsaved changes");
  expect(writes).toHaveLength(3);
  await page.getByRole("button", { name: "Save template set", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Template set saved.");
  expect(writes).toHaveLength(4);
  expect(writes[3]).toEqual({ id: "template-1", displayOrder: 0, status: "ARCHIVED" });
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Status for Drinks", exact: true })).toHaveValue("ARCHIVED");
  await expect(page.getByRole("combobox", { name: "Status for Menu", exact: true })).toHaveValue("PUBLISHED");
});

test("admin edits set details, cover and publication", async ({ page }) => {
  const id = "019a4500-0000-7000-8000-000000000001";
  let set = {
    id,
    key: "planet-tea",
    name: "Planet Tea",
    description: "A playful tea shop",
    category: "Tea shop",
    cuisine: "Taiwanese",
    style: "Playful",

    tags: ["Space"],
    status: "DRAFT",
    displayImageUrl: "",
    featuredTemplateId: "",
  };
  await page.route(
    /\/api\/v1\/admin\/template-sets(?:\/[^?]+)?(?:\?.*)?$/,
    async (route) => {
      if (route.request().method() === "PUT") {
        const body = route.request().postDataJSON();
        expect(body.templates).toBeUndefined();
        expect(body.id).toBeUndefined();
        set = { ...set, ...body };
        return route.fulfill({ json: { id } });
      }
      const url = new URL(route.request().url());
      return route.fulfill({
        json: url.pathname.endsWith(id)
          ? { ...set, templates: [] }
          : {
              items: [
                {
                  ...set,
                  templateCount: 0,
                  matchingTemplateCount: 0,
                  stationeryTypes: [],
                  previews: [],
                },
              ],
              totalItems: 1,
            },
      });
    },
  );
  await page.goto("/template-sets");
  await page.getByRole("link", { name: "Manage set", exact: true }).click();
  await expect(page.getByLabel("Restaurant name", { exact: true })).toHaveValue(
    "Planet Tea",
  );
  await page
    .getByLabel("Description", { exact: true })
    .fill("Coordinated bubble tea stationery");
  const cuisine = page.getByRole("combobox", { name: "Cuisine", exact: true });
  await cuisine.fill("Viet");
  await expect(
    page.getByRole("option", { name: "Vietnamese", exact: true }),
  ).toBeVisible();
  const dropdown = page.locator(".autocomplete-content");
  await expect(dropdown).toHaveCSS("background-color", "rgb(255, 253, 249)");
  const anchor = await page
    .locator(".autocomplete-anchor")
    .nth(1)
    .boundingBox();
  const bounds = await dropdown.boundingBox();
  expect(Math.abs(bounds!.x - anchor!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(bounds!.width - anchor!.width)).toBeLessThanOrEqual(1);
  await page.screenshot({
    path: `/tmp/sizzle-autocomplete-${test.info().project.name}-after.png`,
  });
  await cuisine.press("ArrowDown");
  await cuisine.press("Enter");
  await expect(cuisine).toHaveValue("Vietnamese");
  const style = page.getByRole("combobox", { name: "Style", exact: true });
  await style.fill("Hand-painted coastal");
  await page
    .getByRole("option", { name: "Use “Hand-painted coastal”", exact: true })
    .click();
  await expect(style).toHaveValue("Hand-painted coastal");
  await page.getByLabel("Status", { exact: true }).selectOption("PUBLISHED");
  await page
    .getByRole("button", { name: "Save template set", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Template set saved");
  expect(set.description).toBe("Coordinated bubble tea stationery");
  expect(set.status).toBe("PUBLISHED");
  expect(set.cuisine).toBe("Vietnamese");
  expect(set.style).toBe("Hand-painted coastal");
  await page.reload();
  await expect(page.getByLabel("Description", { exact: true })).toHaveValue(
    set.description,
  );
});
