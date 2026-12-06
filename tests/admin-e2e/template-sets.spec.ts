import { expect, test } from "@playwright/test";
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
