import type { AccountProfileInput, SavedShippingAddress } from "./validation";
import {
  emptyCheckoutAddress,
  normalizeCheckoutAddress,
  type CheckoutAddress,
} from "../commerce/address";
import { connectToDatabase, isDatabaseConfigured } from "../db/mongoose";

/** Only these paths are sent to the Settings page or used in an update. */
export const ACCOUNT_SETTINGS_SELECT = {
  name: 1,
  email: 1,
  phone: 1,
  shippingAddress: 1,
} as const;

export interface AccountSettings {
  name: string;
  email: string;
  phone: string;
  shippingAddress: SavedShippingAddress | null;
}

export const PROFILE_MESSAGES = {
  saved: "Settings saved.",
  unauthorized: "Sign in to update your settings.",
  invalid: "Check the details and try again.",
} as const;

const REQUIRED_ADDRESS_FIELDS: readonly (keyof SavedShippingAddress)[] = [
  "firstName",
  "lastName",
  "addressLine1",
  "city",
  "postCode",
  "country",
];

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function normalizedSavedAddress(value: unknown): SavedShippingAddress | null {
  if (!value || typeof value !== "object") return null;

  const source = value as Record<string, unknown>;
  const address: SavedShippingAddress = {
    firstName: text(source.firstName),
    lastName: text(source.lastName),
    addressLine1: text(source.addressLine1),
    addressLine2: text(source.addressLine2),
    city: text(source.city),
    state: text(source.state),
    postCode: text(source.postCode),
    country: text(source.country).toUpperCase(),
    phone: text(source.phone),
  };

  const complete = REQUIRED_ADDRESS_FIELDS.every(
    (field) => address[field].length > 0,
  );
  return complete && /^[A-Z]{2}$/.test(address.country) ? address : null;
}

/**
 * Reads Settings data straight from the session user's document.
 *
 * Returns null in a fresh clone without a database instead of throwing, so the
 * page can still render its signed-out state during local setup.
 */
export async function getAccountSettings(
  userId: string,
): Promise<AccountSettings | null> {
  if (!isDatabaseConfigured()) return null;

  await connectToDatabase();
  // Loaded only for a real database read so the pure Settings contracts stay
  // importable in Node's test runner without pulling in the Mongoose model.
  const { User } = await import("../db/models/user");
  const user = await User.findById(userId)
    .select(ACCOUNT_SETTINGS_SELECT)
    .lean();

  if (!user) return null;

  return {
    name: text(user.name),
    email: text(user.email),
    phone: text(user.phone),
    shippingAddress: normalizedSavedAddress(user.shippingAddress),
  };
}

export function buildProfileUpdate(
  input: AccountProfileInput,
  userId: string,
): {
  filter: { _id: string };
  update: {
    $set: {
      name: string;
      phone: string;
      shippingAddress: SavedShippingAddress;
    };
  };
} {
  const address = input.shippingAddress;
  return {
    // The only ownership boundary is the id from the live session. No value
    // from the request body can select a different user document.
    filter: { _id: userId },
    update: {
      $set: {
        name: input.name,
        phone: input.phone,
        shippingAddress: {
          firstName: address.firstName,
          lastName: address.lastName,
          addressLine1: address.addressLine1,
          addressLine2: address.addressLine2,
          city: address.city,
          state: address.state,
          postCode: address.postCode,
          country: address.country,
          phone: address.phone,
        },
      },
    },
  };
}

export function savedAddressToCheckoutAddress(
  saved: SavedShippingAddress | null,
  email: string,
): CheckoutAddress {
  const draft = emptyCheckoutAddress(email);
  if (!saved) return draft;

  return normalizeCheckoutAddress({
    ...draft,
    firstName: saved.firstName,
    lastName: saved.lastName,
    addressLine1: saved.addressLine1,
    addressLine2: saved.addressLine2,
    city: saved.city,
    state: saved.state,
    postCode: saved.postCode,
    country: saved.country,
    phone: saved.phone,
  });
}

export function passwordCardMode(hasPassword: boolean): "form" | "oauth-note" {
  return hasPassword ? "form" : "oauth-note";
}
