import { z } from "zod";
import catalogue from "./stationery.json";
export const stationeryTypes = catalogue;
export const stationeryLabel = (id: string) =>
  stationeryTypes.find((t) => t.id === id)?.name || id;

export const designNameSchema = z
  .string()
  .trim()
  .min(1, "Give your design a name.")
  .max(80, "Use 80 characters or fewer.");
export const designSchema = z.object({
  revision: z.number().int().nonnegative().optional(),
  thumbnailUrl: z.string().optional(),
  id: z.string().min(1),
  name: designNameSchema,
  template: z.string(),
  type: z.string(),
  edited: z.number(),
  pages: z.number().int().positive(),
  status: z.string(),
  menuTitle: z.string().optional(),
});
export const templateSchema = z.object({
  catalogueStatus: z.string().optional(),
  displayOrder: z.number().optional(),
  setId: z.string().optional(),
  stationeryType: z.string().optional(),
  pages: z.number().optional(),
  widthMm: z.number().optional(),
  heightMm: z.number().optional(),
  widthPx: z.number().optional(),
  heightPx: z.number().optional(),
  revision: z.number().int().nonnegative().optional(),
  thumbnailUrl: z.string().optional(),
  id: z.string(),
  name: z.string(),
  style: z.string(),
  type: z.string(),
  color: z.enum(["Warm", "Cool"]),
  tag: z.string(),
  title: z.string(),
  kicker: z.string(),
  sub: z.string(),
  section: z.string(),
  items: z.array(z.tuple([z.string(), z.string(), z.string()])),
  footer: z.string(),
});
export const assetSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  size: z.string(),
  data: z.string().optional(),
});
export const orderSchema = z.object({
  id: z.string(),
  name: z.string(),
  template: z.string(),
  qty: z.number(),
  date: z.string(),
  status: z.enum([
    "Pending",
    "In production",
    "Shipped",
    "Delivered",
    "Cancelled",
  ]),
  total: z.number().nullable(),
  delivery: z.string(),
  paper: z.string(),
  subtotal: z.number().nullable().optional(),
  shipping: z.number().nullable().optional(),
  tax: z.number().nullable().optional(),
  shippingAddress: z.array(z.string()).optional(),
  billingAddress: z.array(z.string()).optional(),
  items: z
    .array(
      z.object({
        id: z.string().optional(),
        designId: z.string().optional(),
        designName: z.string().optional(),
        revision: z.number().optional(),
        unit: z.string().optional(),
        pageIds: z.array(z.string()).optional(),
        production: z.record(z.string(), z.unknown()).optional(),
        name: z.string(),
        quantity: z.number(),
        size: z.string(),
        sides: z.string(),
        paper: z.string(),
        finish: z.string(),
        amount: z.number().nullable(),
      }),
    )
    .optional(),
  payment: z.object({ status: z.string(), method: z.string() }).optional(),
  deliveryDetails: z
    .object({
      method: z.string(),
      estimate: z.string(),
      carrier: z.string().nullable(),
      tracking: z.string().nullable(),
    })
    .optional(),
});
export type Design = z.infer<typeof designSchema>;
export type Template = z.infer<typeof templateSchema>;
export type BrandAsset = z.infer<typeof assetSchema>;
export type PrintOrder = z.infer<typeof orderSchema>;
export type NewDesign = Omit<Design, "id" | "edited">;
export type NewAsset = Omit<BrandAsset, "id">;
export interface TemplateFilters {
  q: string;
  style: string;
  type: string;
  color: string;
}

export const templateSetSchema = z.object({
  id: z.string(),
  key: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.string(),
  cuisine: z.string(),
  style: z.string(),
  tags: z.array(z.string()),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  displayImageUrl: z.string(),
  featuredTemplateId: z.string(),
});
export type TemplateSet = z.infer<typeof templateSetSchema>;
export interface TemplateSetSummary extends TemplateSet {
  templateCount: number;
  matchingTemplateCount: number;
  stationeryTypes: string[];
  previews: Template[];
}
export interface TemplateSetDetails extends TemplateSet {
  templates: Template[];
}
export interface TemplateSetFilters {
  q?: string;
  stationeryType?: string;
  style?: string;
  status?: string;
  page?: number;
  limit?: number;
}
export interface TemplateSetPage {
  items: TemplateSetSummary[];
  totalItems: number;
}
