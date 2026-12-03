import { paypalBaseUrl, paypalClientId, paypalClientSecret } from "./config";

/**
 * Server-side PayPal REST client.
 *
 * Uses the v2 Checkout Orders API directly so no native SDK has to be
 * compiled on Vercel. Access tokens are cached in-process and refreshed
 * before they expire.
 */

interface TokenCache {
  token: string;
  expiresAt: number;
}

let cachedToken: TokenCache | null = null;

async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.token;
  }

  const credentials = Buffer.from(
    `${paypalClientId()}:${paypalClientSecret()}`,
  ).toString("base64");

  const response = await fetch(`${paypalBaseUrl()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!response.ok) {
    throw new Error(`PayPal auth failed (${response.status}).`);
  }

  const data = (await response.json()) as {
    access_token: string;
    expires_in: number;
  };

  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  return data.access_token;
}

export interface PayPalAmount {
  currency_code: string;
  value: string;
  breakdown?: {
    item_total: { currency_code: string; value: string };
    shipping: { currency_code: string; value: string };
  };
}

export interface PayPalItem {
  name: string;
  unit_amount: { currency_code: string; value: string };
  quantity: string;
  sku?: string;
}

export async function createPayPalOrder(input: {
  referenceId: string;
  amount: PayPalAmount;
  items: PayPalItem[];
  returnUrl: string;
  cancelUrl: string;
}): Promise<{ id: string; status: string }> {
  const token = await getAccessToken();

  const response = await fetch(`${paypalBaseUrl()}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: input.referenceId,
          amount: input.amount,
          items: input.items,
        },
      ],
      application_context: {
        brand_name: "Foldren",
        landing_page: "NO_PREFERENCE",
        user_action: "PAY_NOW",
        return_url: input.returnUrl,
        cancel_url: input.cancelUrl,
      },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`PayPal create order failed (${response.status}): ${text.slice(0, 300)}`);
  }

  return (await response.json()) as { id: string; status: string };
}

export async function capturePayPalOrder(orderId: string): Promise<{
  id: string;
  status: string;
  purchase_units?: Array<{
    payments?: { captures?: Array<{ id: string; status: string; amount: { value: string; currency_code: string } }> };
  }>;
}> {
  const token = await getAccessToken();

  const response = await fetch(
    `${paypalBaseUrl()}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`PayPal capture failed (${response.status}): ${text.slice(0, 300)}`);
  }

  return (await response.json()) as {
    id: string;
    status: string;
    purchase_units?: Array<{
      payments?: { captures?: Array<{ id: string; status: string; amount: { value: string; currency_code: string } }> };
    }>;
  };
}

export async function getPayPalOrder(orderId: string): Promise<{
  id: string;
  status: string;
  purchase_units?: Array<{ amount: { value: string; currency_code: string } }>;
}> {
  const token = await getAccessToken();
  const response = await fetch(
    `${paypalBaseUrl()}/v2/checkout/orders/${encodeURIComponent(orderId)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!response.ok) throw new Error(`PayPal get order failed (${response.status}).`);
  return (await response.json()) as {
    id: string;
    status: string;
    purchase_units?: Array<{ amount: { value: string; currency_code: string } }>;
  };
}
