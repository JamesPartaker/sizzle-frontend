import { z } from "zod";
import {
  templateSetSchema,
  stationeryLabel,
  type Template,
  type TemplateSetPage,
  type TemplateSetDetails,
  type TemplateSetFilters,
} from "@sizzle/schemas";
const child = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  stationeryType: z.string(),
  revision: z.number(),
  status: z.string(),
  displayOrder: z.number(),
  details: z.record(z.string(), z.unknown()),
});
export function catalogueTemplate(
  t: z.infer<typeof child>,
  setId: string,
  origin: string,
): Template {
  const d = t.details;
  return {
    id: t.id,
    setId,
    catalogueStatus: t.status,
    displayOrder: t.displayOrder,
    name: t.name,
    stationeryType: t.stationeryType,
    type: stationeryLabel(t.stationeryType),
    revision: t.revision,
    thumbnailUrl: t.revision
      ? `${origin}/api/v1/templates/${encodeURIComponent(t.id)}/revisions/${t.revision}/thumbnail`
      : undefined,
    style: String(d.style || ""),
    color: "Warm",
    tag: t.description,
    title: t.name,
    kicker: "",
    sub: t.description,
    section: "",
    items: [],
    footer: "",
    pages: Number(d.pages || 1),
    ...Object.fromEntries(
      ["widthMm", "heightMm", "widthPx", "heightPx"]
        .filter((k) => typeof d[k] === "number")
        .map((k) => [k, d[k]]),
    ),
  };
}
export function parseSetPage(value: unknown, origin: string): TemplateSetPage {
  const page = z
    .object({
      totalItems: z.number(),
      items: z.array(
        templateSetSchema.extend({
          templateCount: z.number(),
          matchingTemplateCount: z.number(),
          stationeryTypes: z.array(z.string()),
          previews: z.array(child),
        }),
      ),
    })
    .parse(value);
  return {
    ...page,
    items: page.items.map((s) => ({
      ...s,
      previews: s.previews.map((t) => catalogueTemplate(t, s.id, origin)),
    })),
  };
}
export function parseSetDetails(
  value: unknown,
  origin: string,
): TemplateSetDetails {
  const set = templateSetSchema
    .extend({ templates: z.array(child) })
    .parse(value);
  return {
    ...set,
    templates: set.templates.map((t) => catalogueTemplate(t, set.id, origin)),
  };
}
export function setQuery(filters: TemplateSetFilters = {}) {
  return new URLSearchParams(
    Object.entries(filters)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => [k, String(v)]),
  ).toString();
}
