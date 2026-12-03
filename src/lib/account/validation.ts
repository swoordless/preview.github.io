import { z } from "zod";

import { normalizeCountry } from "../commerce/shipping";

/**
 * Settings input contract.
 *
 * This schema is shared by the Settings form and the profile API. The browser
 * uses it for quick feedback; the server remains the authority and never trusts
 * a value because the client already checked it.
 */

export interface SavedShippingAddress {
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postCode: string;
  country: string;
  phone: string;
}

const optionalPhoneSchema = z
  .string({ error: "Enter a valid phone number." })
  .trim()
  .max(32, "That phone number is too long.")
  .regex(/^[0-9 +()\-]*$/, "Use digits, spaces, +, - and parentheses only.")
  .default("");

const optionalLineSchema = (max: number, label: string) =>
  z
    .string({ error: `Enter ${label}.` })
    .trim()
    .max(max, `That ${label} is too long.`)
    .default("");

const requiredLineSchema = (max: number, label: string) =>
  z
    .string({ error: `Enter ${label}.` })
    .trim()
    .min(1, `Enter ${label}.`)
    .max(max, `That ${label} is too long.`);

const countrySchema = z
  .string({ error: "Enter a two-letter country code." })
  .trim()
  .refine((value) => normalizeCountry(value) !== null, {
    message: "Select a country from the list.",
  })
  .transform((value) => normalizeCountry(value) ?? "");

const nameSchema = z
  .string({ error: "Enter your name." })
  .trim()
  .min(2, "Enter at least two characters.")
  .max(80, "That name is too long.");

export const accountProfileSchema = z.object({
  name: nameSchema,
  phone: optionalPhoneSchema,
  shippingAddress: z.object({
    firstName: requiredLineSchema(80, "first name"),
    lastName: requiredLineSchema(80, "last name"),
    addressLine1: requiredLineSchema(120, "address line 1"),
    addressLine2: optionalLineSchema(120, "address line 2"),
    city: requiredLineSchema(80, "city"),
    state: optionalLineSchema(80, "state or region"),
    postCode: requiredLineSchema(20, "postal code"),
    country: countrySchema,
    phone: optionalPhoneSchema,
  }),
});

export type AccountProfileInput = z.infer<typeof accountProfileSchema>;
