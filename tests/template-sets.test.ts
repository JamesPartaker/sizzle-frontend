import { expect, it } from "vitest";
import {
  createDemoClient,
  createGoWorkspaceClient,
} from "../packages/api-client/src/index";
import { stationeryTypes } from "../packages/schemas/src/index";

it("demo search returns each set once with all siblings available outside the filter", async () => {
  const client = createDemoClient({ getItem: () => null, setItem: () => {} });
  const page = await client.templateSets.list({
    q: "after",
    stationeryType: "loyalty-card",
  });
  expect(page.totalItems).toBe(1);
  expect(page.items[0].previews[0].stationeryType).toBe("loyalty-card");
  const detail = await client.templateSets.get(page.items[0].id);
  expect(detail.templates.map((t) => t.stationeryType)).toEqual([
    "drinks-menu",
    "loyalty-card",
  ]);
  expect(
    (
      await client.templateSets.list({
        q: "after",
        stationeryType: "cup-sleeve",
      })
    ).totalItems,
  ).toBe(0);
});
it("live set catalogue preserves identity, real types, print/digital sizes and full modal details", async () => {
  const child = {
    id: "social",
    name: "Galaxy Duo",
    description: "A promotion",
    stationeryType: "social-post",
    revision: 3,
    status: "PUBLISHED",
    displayOrder: 4,
    details: { pages: 2, widthPx: 1080, heightPx: 1350, style: "Playful" },
  };
  const group = {
    id: "tea",
    key: "tea",
    name: "Planet Tea",
    description: "Bubble tea",
    category: "Tea shop",
    cuisine: "Taiwanese",
    style: "Playful",

    tags: ["Space"],
    status: "PUBLISHED",
    displayImageUrl: "https://images.test/set.png",
    featuredTemplateId: "social",
  };
  const urls: string[] = [];
  const client = createGoWorkspaceClient("https://api.test", async (url) => {
    urls.push(String(url));
    return Response.json(
      String(url).includes("?")
        ? {
            totalItems: 1,
            items: [
              {
                ...group,
                templateCount: 8,
                matchingTemplateCount: 2,
                stationeryTypes: ["social-post"],
                previews: [child],
              },
            ],
          }
        : { ...group, templates: [child] },
    );
  });
  const page = await client.templateSets.list({
    q: "tea & pearls",
    stationeryType: "social-post",
    page: 2,
    limit: 12,
  });
  expect(new URL(urls[0]).searchParams.get("q")).toBe("tea & pearls");
  expect(page.items[0].templateCount).toBe(8);
  expect(page.items[0].previews[0]).toMatchObject({
    setId: "tea",
    type: "Social post",
    widthPx: 1080,
    heightPx: 1350,
    pages: 2,
  });
  expect(page.items[0].previews[0].thumbnailUrl).toBe(
    "https://api.test/api/v1/templates/social/revisions/3/thumbnail",
  );
  expect((await client.templateSets.get("tea")).templates[0].id).toBe("social");
});
it("stationery IDs are unique and span every generator category", () => {
  expect(new Set(stationeryTypes.map((t) => t.id)).size).toBe(
    stationeryTypes.length,
  );
  expect(new Set(stationeryTypes.map((t) => t.group))).toEqual(
    new Set([
      "menus",
      "table",
      "signage",
      "packaging",
      "marketing",
      "digital",
      "stationery",
    ]),
  );
});
