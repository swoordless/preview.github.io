/**
 * Shared checkout address shape and comparison helpers.
 *
 * Checkout prices and pays for the address that was saved for the visit, not
 * whatever happens to be typed in the form at payment time. Keeping the draft
 * and saved value in one shape makes that boundary explicit and testable.
 */

export interface CheckoutAddress {
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postCode: string;
  country: string;
  email: string;
  phone: string;
}

const FIELDS: readonly (keyof CheckoutAddress)[] = [
  "firstName",
  "lastName",
  "addressLine1",
  "addressLine2",
  "city",
  "state",
  "postCode",
  "country",
  "email",
  "phone",
];

export function emptyCheckoutAddress(email: string): CheckoutAddress {
  return {
    firstName: "",
    lastName: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postCode: "",
    country: "US",
    email,
    phone: "",
  };
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function normalizeCheckoutAddress(address: CheckoutAddress): CheckoutAddress {
  return {
    firstName: text(address.firstName),
    lastName: text(address.lastName),
    addressLine1: text(address.addressLine1),
    addressLine2: text(address.addressLine2),
    city: text(address.city),
    state: text(address.state),
    postCode: text(address.postCode),
    country: text(address.country).toUpperCase(),
    email: text(address.email),
    phone: text(address.phone),
  };
}

export function isCompleteCheckoutAddress(address: CheckoutAddress): boolean {
  const value = normalizeCheckoutAddress(address);
  return Boolean(
    value.firstName &&
      value.lastName &&
      value.addressLine1 &&
      value.city &&
      value.postCode &&
      value.email &&
      /^[A-Z]{2}$/.test(value.country),
  );
}

export function checkoutAddressMatches(
  saved: CheckoutAddress,
  draft: CheckoutAddress,
): boolean {
  const a = normalizeCheckoutAddress(saved);
  const b = normalizeCheckoutAddress(draft);
  return FIELDS.every((field) => a[field] === b[field]);
}
