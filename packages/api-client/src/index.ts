import { z } from "zod";
const zPages = (v: unknown) =>
  z.array(z.object({ id: z.string(), name: z.string() })).parse(v);
import { parseSetPage, parseSetDetails, setQuery } from "./template-sets";
import {
  designSchema,
  designNameSchema,
  templateSchema,
  assetSchema,
  orderSchema,
} from "@sizzle/schemas";
import type {
  Design,
  Template,
  BrandAsset,
  PrintOrder,
  NewDesign,
  NewAsset,
  TemplateSetPage,
  TemplateSetDetails,
  TemplateSetFilters,
} from "@sizzle/schemas";
import * as fixtures from "./fixtures";
export { fixtures };
export { createGoWorkspaceClient } from "./workspace-api";

export interface SizzleClient {
  designs: {
    list(): Promise<Design[]>;
    create(input: NewDesign): Promise<Design>;
    rename(id: string, name: string): Promise<Design>;
    duplicate(id: string): Promise<Design>;
    remove(id: string): Promise<void>;
    restore(design: Design): Promise<Design>;
  };
  templateSets: {
    list(filters?: TemplateSetFilters): Promise<TemplateSetPage>;
    get(id: string): Promise<TemplateSetDetails>;
  };
  templates: {
    list(): Promise<Template[]>;
    pages(id: string): Promise<{ id: string; name: string }[]>;
  };
  assets: {
    list(): Promise<BrandAsset[]>;
    upload(input: NewAsset): Promise<BrandAsset>;
  };
  orders: {
    list(): Promise<PrintOrder[]>;
    get(id: string): Promise<PrintOrder | null>;
  };
}
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
/** REST adapter. Endpoints below are an explicit integration contract, not a claim about the Go server. */
export function createHttpClient(
  baseUrl: string,
  fetcher: typeof fetch = fetch,
): SizzleClient {
  const request = async (path: string, method = "GET", body?: unknown) => {
    const response = await fetcher(`${baseUrl.replace(/\/$/, "")}${path}`, {
      method,
      credentials: "include",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok)
      throw new ApiError(
        `Request failed (${response.status}). Please try again.`,
        response.status,
      );
    return response.status === 204 ? undefined : response.json();
  };
  return {
    designs: {
      list: async () => designSchema.array().parse(await request("/designs")),
      create: async (input) =>
        designSchema.parse(await request("/designs", "POST", input)),
      rename: async (id, name) =>
        designSchema.parse(
          await request(`/designs/${encodeURIComponent(id)}`, "PATCH", {
            name: designNameSchema.parse(name),
          }),
        ),
      duplicate: async (id) =>
        designSchema.parse(
          await request(`/designs/${encodeURIComponent(id)}/duplicate`, "POST"),
        ),
      remove: async (id) => {
        await request(`/designs/${encodeURIComponent(id)}`, "DELETE");
      },
      restore: async (design) =>
        designSchema.parse(
          await request(
            `/designs/${encodeURIComponent(design.id)}/restore`,
            "POST",
            design,
          ),
        ),
    },
    templateSets: {
      list: async (filters) =>
        parseSetPage(
          await request(`/template-sets?${setQuery(filters)}`),
          baseUrl.replace(/\/$/, ""),
        ),
      get: async (id) =>
        parseSetDetails(
          await request(`/template-sets/${encodeURIComponent(id)}`),
          baseUrl.replace(/\/$/, ""),
        ),
    },
    templates: {
      pages: async (id) =>
        zPages(
          await request(`/templates/${encodeURIComponent(id)}/preview-pages`),
        ),
      list: async () =>
        templateSchema.array().parse(await request("/templates")),
    },
    assets: {
      list: async () => assetSchema.array().parse(await request("/assets")),
      upload: async (input) =>
        assetSchema.parse(await request("/assets", "POST", input)),
    },
    orders: {
      list: async () => orderSchema.array().parse(await request("/orders")),
      get: async (id) =>
        orderSchema.parse(await request(`/orders/${encodeURIComponent(id)}`)),
    },
  };
}
export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}
/** Browser-local implementation for the exported prototype. Never silently switches from live API to demo. */
export function createDemoClient(storage: StorageAdapter): SizzleClient {
  function read<T>(key: string, fallback: T, parse: (value: unknown) => T): T {
    try {
      const raw = storage.getItem(key);
      return raw ? parse(JSON.parse(raw)) : structuredClone(fallback);
    } catch {
      return structuredClone(fallback);
    }
  }
  const allDesigns = () =>
    read("sizzle-docs", fixtures.designs, (value) =>
      designSchema.array().parse(value),
    );
  const allUploads = () =>
    read<BrandAsset[]>("sizzle-assets", [], (value) =>
      assetSchema.array().parse(value),
    );
  const save = (designs: Design[]) =>
    storage.setItem("sizzle-docs", JSON.stringify(designs));
  const requireDesign = (id: string) => {
    const design = allDesigns().find((d) => d.id === id);
    if (!design) throw new ApiError("Design not found.", 404);
    return design;
  };
  return {
    designs: {
      list: async () => allDesigns(),
      create: async (input) => {
        const design = designSchema.parse({
          ...input,
          id: crypto.randomUUID(),
          edited: Date.now(),
        });
        save([design, ...allDesigns()]);
        return design;
      },
      rename: async (id, name) => {
        const design = {
          ...requireDesign(id),
          name: designNameSchema.parse(name),
          edited: Date.now(),
        };
        save(allDesigns().map((d) => (d.id === id ? design : d)));
        return design;
      },
      duplicate: async (id) => {
        const original = requireDesign(id);
        const copy = {
          ...original,
          id: crypto.randomUUID(),
          name: `${original.name} (copy)`.slice(0, 80),
          status: "Draft",
          edited: Date.now(),
        };
        save([copy, ...allDesigns()]);
        return copy;
      },
      remove: async (id) => {
        requireDesign(id);
        save(allDesigns().filter((d) => d.id !== id));
      },
      restore: async (input) => {
        const design = designSchema.parse(input);
        const current = allDesigns();
        if (!current.some((d) => d.id === design.id))
          save([design, ...current]);
        return design;
      },
    },
    templateSets: {
      list: async (filters = {}) => {
        const q = (filters.q || "").toLowerCase();
        const items = fixtures.templateSets
          .filter(
            (s) =>
              (!q ||
                `${s.name} ${s.description} ${s.category} ${s.cuisine} ${s.style} ${s.tags.join(" ")} ${s.templates.map((t) => `${t.name} ${t.type}`).join(" ")}`
                  .toLowerCase()
                  .includes(q)) &&
              (!filters.stationeryType ||
                s.templates.some(
                  (t) => t.stationeryType === filters.stationeryType,
                )) &&
              (!filters.style || s.style === filters.style),
          )
          .map((s) => ({
            ...s,
            templateCount: s.templates.length,
            matchingTemplateCount: s.templates.filter(
              (t) =>
                !filters.stationeryType ||
                t.stationeryType === filters.stationeryType,
            ).length,
            stationeryTypes: [
              ...new Set(s.templates.map((t) => t.stationeryType!)),
            ],
            previews: [...s.templates]
              .sort(
                (a, b) =>
                  Number(b.stationeryType === filters.stationeryType) -
                  Number(a.stationeryType === filters.stationeryType),
              )
              .slice(0, 6),
          }));
        const start = ((filters.page || 1) - 1) * (filters.limit || 12);
        return structuredClone({
          items: items.slice(start, start + (filters.limit || 12)),
          totalItems: items.length,
        });
      },
      get: async (id) => {
        const set = fixtures.templateSets.find((s) => s.id === id);
        if (!set) throw new ApiError("Template set not found.", 404);
        return structuredClone(set);
      },
    },
    templates: {
      list: async () => structuredClone(fixtures.templates),
      pages: async () => [{ id: "page_1", name: "Front" }],
    },
    assets: {
      list: async () => [...allUploads(), ...structuredClone(fixtures.assets)],
      upload: async (input) => {
        const asset = assetSchema.parse({ ...input, id: crypto.randomUUID() });
        storage.setItem(
          "sizzle-assets",
          JSON.stringify([asset, ...allUploads()]),
        );
        return asset;
      },
    },
    orders: {
      list: async () => structuredClone(fixtures.orders),
      get: async (id) =>
        structuredClone(fixtures.orders.find((o) => o.id === id) || null),
    },
  };
}
export {
  createGoApiClient,
  GoApiError,
  goDesignSchema,
  goAssetSchema,
} from "./go-api";
export type {
  GoDesign,
  GoAsset,
  GoDesignInput,
  GoUploadRequest,
} from "./go-api";
export * from "./ordering";
