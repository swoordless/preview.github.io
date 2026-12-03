import { connectToDatabase, isDatabaseConfigured } from "@/lib/db/mongoose";
import { Discount } from "@/lib/db/models/discount";

export interface DiscountRecord {
  id: string;
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrderCents: number;
  maxUses: number | null;
  uses: number;
  expiresAt: string | null;
  active: boolean;
  description: string | null;
  createdAt: string;
}

function toRecord(doc: Record<string, unknown>): DiscountRecord {
  return {
    id: String(doc._id),
    code: String(doc.code),
    type: doc.type === "fixed" ? "fixed" : "percent",
    value: Number(doc.value),
    minOrderCents: Number(doc.minOrderCents ?? 0),
    maxUses: doc.maxUses == null ? null : Number(doc.maxUses),
    uses: Number(doc.uses ?? 0),
    expiresAt: doc.expiresAt ? new Date(doc.expiresAt as Date).toISOString() : null,
    active: Boolean(doc.active),
    description: (doc.description as string) ?? null,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt as Date).toISOString()
      : new Date().toISOString(),
  };
}

export async function listDiscounts(): Promise<DiscountRecord[]> {
  if (!isDatabaseConfigured()) return [];
  await connectToDatabase();
  const docs = await Discount.find({}).sort({ createdAt: -1 }).lean();
  return docs.map((doc) => toRecord(doc as unknown as Record<string, unknown>));
}

export async function createDiscount(input: {
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrderCents?: number;
  maxUses?: number | null;
  expiresAt?: string | null;
  active?: boolean;
  description?: string | null;
}): Promise<DiscountRecord> {
  await connectToDatabase();
  const doc = await Discount.create({
    code: input.code.toUpperCase().trim(),
    type: input.type,
    value: input.value,
    minOrderCents: input.minOrderCents ?? 0,
    maxUses: input.maxUses ?? null,
    expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
    active: input.active ?? true,
    description: input.description ?? null,
  });
  return toRecord(doc.toObject() as unknown as Record<string, unknown>);
}

export async function updateDiscount(
  id: string,
  patch: Partial<{
    code: string;
    type: "percent" | "fixed";
    value: number;
    minOrderCents: number;
    maxUses: number | null;
    expiresAt: string | null;
    active: boolean;
    description: string | null;
  }>,
): Promise<DiscountRecord | null> {
  await connectToDatabase();
  const update: Record<string, unknown> = {};
  if (patch.code !== undefined) update.code = patch.code.toUpperCase().trim();
  if (patch.type !== undefined) update.type = patch.type;
  if (patch.value !== undefined) update.value = patch.value;
  if (patch.minOrderCents !== undefined) update.minOrderCents = patch.minOrderCents;
  if (patch.maxUses !== undefined) update.maxUses = patch.maxUses;
  if (patch.expiresAt !== undefined)
    update.expiresAt = patch.expiresAt ? new Date(patch.expiresAt) : null;
  if (patch.active !== undefined) update.active = patch.active;
  if (patch.description !== undefined) update.description = patch.description;

  const doc = await Discount.findByIdAndUpdate(id, { $set: update }, {
    new: true,
    runValidators: true,
  }).lean();
  if (!doc) return null;
  return toRecord(doc as unknown as Record<string, unknown>);
}

export async function deleteDiscount(id: string): Promise<boolean> {
  await connectToDatabase();
  const r = await Discount.deleteOne({ _id: id });
  return r.deletedCount > 0;
}

export async function toggleDiscount(id: string): Promise<DiscountRecord | null> {
  await connectToDatabase();
  const current = await Discount.findById(id).lean();
  if (!current) return null;
  return updateDiscount(id, { active: !current.active });
}
