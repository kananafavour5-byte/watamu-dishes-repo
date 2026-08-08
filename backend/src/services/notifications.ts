// Notification service for order and reservation confirmations.
//
// MOCK MODE (default): logs the message instead of sending it, so the
// reservation and order flows can be built and tested without a live
// Africa's Talking or SendGrid/Resend account.
//
// LIVE MODE: set NOTIFY_MOCK=false and wire in real credentials —
// Africa's Talking for SMS (their SDK: `africastalking`) and
// Resend or SendGrid for email. The call sites (reservations.ts, orders.ts)
// don't need to change either way.

const isMock = process.env.NOTIFY_MOCK !== "false";

export async function sendSms(to: string, message: string): Promise<{ sent: boolean; mock: boolean }> {
  if (isMock) {
    console.log(`[sms:mock] to ${to}: ${message}`);
    return { sent: true, mock: true };
  }
  // Live implementation: call Africa's Talking here using
  // process.env.AT_API_KEY / AT_USERNAME.
  throw new Error("Live SMS not configured — set NOTIFY_MOCK=true or wire in a real provider");
}

export async function sendEmail(
  to: string,
  subject: string,
  body: string
): Promise<{ sent: boolean; mock: boolean }> {
  if (isMock) {
    console.log(`[email:mock] to ${to} — ${subject}: ${body}`);
    return { sent: true, mock: true };
  }
  // Live implementation: call Resend/SendGrid here using process.env.EMAIL_API_KEY.
  throw new Error("Live email not configured — set NOTIFY_MOCK=true or wire in a real provider");
}
