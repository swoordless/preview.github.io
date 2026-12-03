import assert from "node:assert/strict";
import { describe, it } from "node:test";

describe("checkout address helpers", () => {
  it("builds a complete empty draft from the signed-in email", async () => {
    const { emptyCheckoutAddress, isCompleteCheckoutAddress } = await import(
      "../src/lib/commerce/address.ts"
    );
    const address = emptyCheckoutAddress("Ada@example.com");

    assert.equal(address.email, "Ada@example.com");
    assert.equal(address.country, "US");
    assert.equal(isCompleteCheckoutAddress(address), false);
  });

  it("normalizes whitespace and country case before comparing", async () => {
    const { emptyCheckoutAddress, normalizeCheckoutAddress, checkoutAddressMatches } =
      await import("../src/lib/commerce/address.ts");
    const saved = normalizeCheckoutAddress({
      ...emptyCheckoutAddress("ada@example.com"),
      firstName: "Ada",
      lastName: "Lovelace",
      addressLine1: "12 Mercer Street",
      city: "Brooklyn",
      postCode: "11201",
      country: "us",
    });

    assert.equal(saved.country, "US");
    assert.equal(
      checkoutAddressMatches(saved, { ...saved, city: " Brooklyn " }),
      true,
    );
    assert.equal(checkoutAddressMatches(saved, { ...saved, city: "Queens" }), false);
  });
});

describe("account profile schema", () => {
  const valid = {
    name: "Ada Lovelace",
    phone: "+1 (555) 018-2828",
    shippingAddress: {
      firstName: "Ada",
      lastName: "Lovelace",
      addressLine1: "12 Mercer Street",
      addressLine2: "Apt 4B",
      city: "Brooklyn",
      state: "NY",
      postCode: "11201",
      country: " us ",
      phone: "+1 (555) 018-2828",
    },
  };

  it("normalizes a valid two-letter country", async () => {
    const { accountProfileSchema } = await import("../src/lib/account/validation.ts");
    const parsed = accountProfileSchema.parse(valid);

    assert.equal(parsed.shippingAddress.country, "US");
    assert.equal(parsed.name, "Ada Lovelace");
  });

  it("rejects invalid countries, bad phones, and short names", async () => {
    const { accountProfileSchema } = await import("../src/lib/account/validation.ts");

    for (const country of ["USA", "U1", "", "  "]) {
      assert.equal(
        accountProfileSchema.safeParse({
          ...valid,
          shippingAddress: { ...valid.shippingAddress, country },
        }).success,
        false,
        `accepted country ${JSON.stringify(country)}`,
      );
    }
    assert.equal(accountProfileSchema.safeParse({ ...valid, name: "A" }).success, false);
    assert.equal(
      accountProfileSchema.safeParse({ ...valid, phone: "555; DROP TABLE" }).success,
      false,
    );
  });
});

describe("account settings contracts", () => {
  it("uses the session id as the only update filter and saves no auth fields", async () => {
    const { buildProfileUpdate, PROFILE_MESSAGES, ACCOUNT_SETTINGS_SELECT } = await import(
      "../src/lib/account/settings.ts"
    );
    const input = {
      name: "Ada Lovelace",
      phone: "+1 555 018 2828",
      shippingAddress: {
        firstName: "Ada",
        lastName: "Lovelace",
        addressLine1: "12 Mercer Street",
        addressLine2: "",
        city: "Brooklyn",
        state: "NY",
        postCode: "11201",
        country: "US",
        phone: "",
      },
    };

    const result = buildProfileUpdate(input, "session-user-id");

    assert.deepEqual(result.filter, { _id: "session-user-id" });
    assert.equal(result.update.$set.name, input.name);
    assert.equal(result.update.$set.shippingAddress.country, "US");
    for (const forbidden of ["email", "passwordHash", "role", "passwordResetHash"]) {
      assert.equal(Object.hasOwn(result.update.$set, forbidden), false, `saved ${forbidden}`);
    }
    for (const forbidden of ["passwordHash", "role", "passwordResetHash"]) {
      assert.equal(Object.hasOwn(ACCOUNT_SETTINGS_SELECT, forbidden), false, `selected ${forbidden}`);
    }
    // The account email is the read-only source of truth for the Settings
    // header and checkout payload; only auth fields are excluded from reads.
    assert.equal(Object.hasOwn(ACCOUNT_SETTINGS_SELECT, "email"), true);
    assert.doesNotMatch(PROFILE_MESSAGES.saved, /@/);
  });

  it("maps a missing saved address to an empty checkout draft and picks the password mode", async () => {
    const {
      savedAddressToCheckoutAddress,
      passwordCardMode,
    } = await import("../src/lib/account/settings.ts");
    const { emptyCheckoutAddress, isCompleteCheckoutAddress } = await import(
      "../src/lib/commerce/address.ts"
    );

    const draft = savedAddressToCheckoutAddress(null, "ada@example.com");
    assert.deepEqual(draft, emptyCheckoutAddress("ada@example.com"));
    assert.equal(isCompleteCheckoutAddress(draft), false);
    assert.equal(passwordCardMode(true), "form");
    assert.equal(passwordCardMode(false), "oauth-note");
  });
});

describe("profile API contract", () => {
  it("is same-origin, session-scoped, rate-limited, and free of PII logging", async () => {
    const { readFileSync } = await import("node:fs");
    const source = readFileSync(
      new URL("../src/app/api/account/profile/route.ts", import.meta.url),
      "utf8",
    );

    assert.match(source, /isSameOrigin\(request\)/);
    assert.match(source, /getSessionUser\(\)/);
    assert.match(source, /rateLimit\(/);
    assert.match(source, /buildProfileUpdate\(parsed\.data, viewer\.id\)/);
    assert.match(source, /Cache-Control": "no-store"/);
    assert.doesNotMatch(source, /console\./);
    assert.doesNotMatch(source, /track\(/);
    assert.doesNotMatch(source, /email:\s*viewer\.email/);
  });
});

describe("settings page contract", () => {
  it("replaces the standalone password card and renders the three settings cards", async () => {
    const { readFileSync } = await import("node:fs");
    const account = readFileSync(
      new URL("../src/app/(storefront)/account/page.tsx", import.meta.url),
      "utf8",
    );
    const settings = readFileSync(
      new URL("../src/app/(storefront)/account/settings/page.tsx", import.meta.url),
      "utf8",
    );
    const form = readFileSync(
      new URL("../src/components/account/profile-form.tsx", import.meta.url),
      "utf8",
    );
    const source = `${settings}\n${form}`;

    assert.doesNotMatch(account, /ChangePasswordForm/);
    assert.match(account, /href="\/account\/settings"/);
    for (const label of ["Settings", "Personal details", "Shipping address", "Password"]) {
      assert.match(source, new RegExp(label), `missing ${label}`);
    }
    assert.match(settings, /requireUser\("\/account\/settings"\)/);
  });

  it("posts profile changes without logging or navigating with PII", async () => {
    const { readFileSync } = await import("node:fs");
    const form = readFileSync(
      new URL("../src/components/account/profile-form.tsx", import.meta.url),
      "utf8",
    );

    assert.match(form, /\/api\/account\/profile/);
    assert.doesNotMatch(form, /console\./);
    assert.doesNotMatch(form, /router\.push/);
  });
});

describe("checkout prefill wiring", () => {
  it("loads the saved address and keeps payment tied to the saved form", async () => {
    const { readFileSync } = await import("node:fs");
    const page = readFileSync(
      new URL("../src/app/(storefront)/checkout/page.tsx", import.meta.url),
      "utf8",
    );
    const checkout = readFileSync(
      new URL("../src/components/checkout/checkout-placeholder.tsx", import.meta.url),
      "utf8",
    );

    assert.match(page, /savedAddressToCheckoutAddress/);
    assert.match(page, /initialAddress=/);
    assert.match(checkout, /initialAddress/);
    assert.match(checkout, /checkoutAddressMatches/);
    assert.match(checkout, /isCompleteCheckoutAddress/);
    assert.doesNotMatch(checkout, /function savedAddressMatchesForm/);
  });
});

describe("country picker", () => {
  it("offers a broad ISO country list with localized names", async () => {
    const { COUNTRY_OPTIONS, countryName } = await import(
      "../src/lib/commerce/countries.ts"
    );

    assert.equal(COUNTRY_OPTIONS.length, 249);
    for (const code of ["US", "CA", "FR", "JP", "MA", "AU", "BR", "IN", "ZA", "CV"]) {
      assert.ok(
        COUNTRY_OPTIONS.some((option) => option.code === code),
        `missing ${code}`,
      );
    }
    assert.equal(countryName("MA"), "Morocco");
    assert.equal(countryName("US"), "United States");
    assert.equal(
      COUNTRY_OPTIONS.every((option) => /^[A-Z]{2}$/.test(option.code)),
      true,
    );
  });

  it("uses the picker in Settings and checkout and removes the Settings sidebar nav", async () => {
    const { readFileSync } = await import("node:fs");
    const settings = readFileSync(
      new URL("../src/app/(storefront)/account/settings/page.tsx", import.meta.url),
      "utf8",
    );
    const form = readFileSync(
      new URL("../src/components/account/profile-form.tsx", import.meta.url),
      "utf8",
    );
    const checkout = readFileSync(
      new URL("../src/components/checkout/checkout-placeholder.tsx", import.meta.url),
      "utf8",
    );
    const globals = readFileSync(
      new URL("../src/app/globals.css", import.meta.url),
      "utf8",
    );

    assert.doesNotMatch(settings, /AccountSettingsNav/);
    assert.match(form, /COUNTRY_OPTIONS/);
    assert.match(form, /<select/);
    assert.match(checkout, /COUNTRY_OPTIONS/);
    assert.match(checkout, /<select/);
    assert.match(globals, /\*::-webkit-scrollbar/);
  });
});

describe("unified action buttons", () => {
  it("derives every account CTA from the Save changes pill", async () => {
    const { readFileSync } = await import("node:fs");
    const read = (path) =>
      readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
    const styles = read("src/components/account/form-styles.ts");
    const signOut = read("src/components/account/sign-out-button.tsx");
    const authPanel = read("src/components/account/account-auth-panel.tsx");
    const accountPage = read("src/app/(storefront)/account/page.tsx");
    const settingsPage = read("src/app/(storefront)/account/settings/page.tsx");

    assert.match(styles, /export const actionPill =/);
    assert.ok(styles.includes("export const primaryAction = `${actionPill} w-full`;"));
    assert.ok(styles.includes("export const settingsPrimaryAction = actionPill;"));
    assert.ok(signOut.includes("className={actionPill}"));
    assert.ok(authPanel.includes("const googleAction = actionPill;"));
    assert.ok(accountPage.includes("actionPill"));
    assert.ok(settingsPage.includes("actionPill"));
    assert.doesNotMatch(signOut, /rounded-full border border-line/);
  });

  it("uses the sign-in input for every Settings field", async () => {
    const { readFileSync } = await import("node:fs");
    const read = (path) =>
      readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
    const styles = read("src/components/account/form-styles.ts");
    const profileForm = read("src/components/account/profile-form.tsx");
    const passwordForm = read("src/components/account/change-password-form.tsx");
    const authPanel = read("src/components/account/account-auth-panel.tsx");
    const signInInput =
      styles.split("export const fieldInput =")[1]?.split("export const fieldLabel")[0] ?? "";

    assert.ok(signInInput.includes("h-12 w-full rounded-full"));
    assert.ok(signInInput.includes("border border-control bg-white px-5"));
    assert.ok(signInInput.includes("text-sm text-ink"));
    assert.doesNotMatch(styles, /settingsFieldInput/);
    assert.doesNotMatch(styles, /settingsFieldLabel/);

    const errorText =
      styles.split("export const settingsErrorText =")[1]?.split("export const statusPanel")[0] ?? "";
    assert.ok(errorText.includes("mb-4 text-sm leading-relaxed text-destructive"));
    assert.doesNotMatch(errorText, /rounded|border|bg-/);
    assert.doesNotMatch(styles, /settingsFeedbackPill/);

    assert.equal(
      (profileForm.match(/className=\{fieldInput\}/g) ?? []).length,
      12,
      "all 12 Personal details and Shipping address fields should share the sign-in input",
    );
    assert.equal(
      (passwordForm.match(/className=\{fieldInput\}/g) ?? []).length,
      3,
      "all 3 password fields should share the sign-in input",
    );
    assert.doesNotMatch(profileForm, /settingsFieldInput/);
    assert.doesNotMatch(passwordForm, /settingsFieldInput/);
    assert.ok(profileForm.includes("className={settingsErrorText}"));
    assert.doesNotMatch(profileForm, /errorPanel/);
    assert.ok(profileForm.includes("role=\"alert\""));
    assert.ok(profileForm.includes("className={fieldLabel}"));
    assert.ok(passwordForm.includes("className={fieldLabel}"));
    assert.ok(authPanel.includes("const label = fieldLabel;"));

    assert.ok(profileForm.includes('title="Personal details"'));
    assert.ok(
      profileForm.includes(
        "description=\"Used for your account, order confirmations, and support.\"",
      ),
    );
    assert.ok(profileForm.includes('className="grid gap-4 sm:grid-cols-2"'));
    assert.ok(profileForm.includes("readOnly"));
    assert.ok(
      profileForm.includes(
        "Email changes are handled by support so we can verify ownership.",
      ),
    );
    assert.ok(profileForm.includes('href="/contact"'));

    const labels = [
      "Full name",
      "Phone number — optional",
      "Email address",
      "First name",
      "Last name",
      "Address line 1",
      "Address line 2 — optional",
      "City",
      "State / region — optional",
      "Postal code",
      "Country",
      "Delivery phone — optional",
      "Current password",
      "New password",
      "Confirm new password",
    ];
    const source = `${profileForm}\n${passwordForm}`;
    for (const label of labels) {
      assert.ok(source.includes(label), `missing label text: ${label}`);
    }
  });
});
