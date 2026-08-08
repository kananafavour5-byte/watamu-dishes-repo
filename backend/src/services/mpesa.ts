import axios from "axios";

// M-Pesa Daraja (Safaricom) STK Push integration.
//
// MOCK MODE (default for local dev): when MPESA_MOCK=true, no request is
// sent to Safaricom at all. initiateStkPush() simulates an accepted push
// and the order is auto-confirmed a few seconds later via simulateCallback(),
// so the full checkout → payment → kitchen pipeline can be built and tested
// without live Daraja credentials.
//
// LIVE MODE: set MPESA_MOCK=false and provide MPESA_CONSUMER_KEY,
// MPESA_CONSUMER_SECRET, MPESA_SHORTCODE, MPESA_PASSKEY, and
// MPESA_CALLBACK_URL (a publicly reachable HTTPS URL Safaricom can POST to —
// e.g. an ngrok tunnel in dev, or your real API host in production).
// MPESA_ENV controls sandbox vs production Daraja hosts.

const isMock = process.env.MPESA_MOCK !== "false";
const baseUrl =
  process.env.MPESA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";

async function getAccessToken(): Promise<string> {
  const key = process.env.MPESA_CONSUMER_KEY;
  const secret = process.env.MPESA_CONSUMER_SECRET;
  const auth = Buffer.from(`${key}:${secret}`).toString("base64");

  const { data } = await axios.get(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  return data.access_token;
}

function timestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(
    d.getMinutes()
  )}${pad(d.getSeconds())}`;
}

function normalizeMsisdn(phone: string): string {
  // Accepts 07xxxxxxxx, +2547xxxxxxxx, or 2547xxxxxxxx — Daraja wants 2547xxxxxxxx
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("254")) return digits;
  if (digits.startsWith("0")) return `254${digits.slice(1)}`;
  return `254${digits}`;
}

export interface StkPushResult {
  merchantRequestId: string;
  checkoutRequestId: string;
  mock: boolean;
}

export async function initiateStkPush(params: {
  phone: string;
  amountKes: number;
  orderId: string;
  accountReference?: string;
}): Promise<StkPushResult> {
  const msisdn = normalizeMsisdn(params.phone);

  if (isMock) {
    console.log(
      `[mpesa:mock] Simulating STK push of KSh ${params.amountKes} to ${msisdn} for order ${params.orderId}`
    );
    return {
      merchantRequestId: `mock-merchant-${params.orderId}`,
      checkoutRequestId: `mock-checkout-${params.orderId}`,
      mock: true,
    };
  }

  const shortcode = process.env.MPESA_SHORTCODE!;
  const passkey = process.env.MPESA_PASSKEY!;
  const ts = timestamp();
  const password = Buffer.from(`${shortcode}${passkey}${ts}`).toString("base64");
  const token = await getAccessToken();

  const { data } = await axios.post(
    `${baseUrl}/mpesa/stkpush/v1/processrequest`,
    {
      BusinessShortCode: shortcode,
      Password: password,
      Timestamp: ts,
      TransactionType: "CustomerPayBillOnline",
      Amount: params.amountKes,
      PartyA: msisdn,
      PartyB: shortcode,
      PhoneNumber: msisdn,
      CallBackURL: process.env.MPESA_CALLBACK_URL,
      AccountReference: params.accountReference || "Watamu Dishes",
      TransactionDesc: `Order ${params.orderId}`,
    },
    { headers: { Authorization: `Bearer ${token}` } }
  );

  return {
    merchantRequestId: data.MerchantRequestID,
    checkoutRequestId: data.CheckoutRequestID,
    mock: false,
  };
}

export function isMockMode(): boolean {
  return isMock;
}
