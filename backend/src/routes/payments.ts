import { Router } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { orders, payments } from "../db/schema";
import { broadcastOrderEvent } from "../ws";

const router = Router();

// Safaricom posts here after the customer approves/declines the STK push.
// This route is intentionally unauthenticated (Daraja can't send a JWT),
// but in production it should be locked down to Safaricom's IP range and/or
// validated against the CheckoutRequestID you stored when initiating the push.
router.post("/mpesa/callback", async (req, res) => {
  const body = req.body?.Body?.stkCallback;
  if (!body) {
    return res.status(400).json({ error: "Malformed M-Pesa callback payload" });
  }

  const checkoutRequestId = body.CheckoutRequestID as string;
  const resultCode = body.ResultCode as number;

  const payment = await db.query.payments.findFirst({
    where: eq(payments.providerReference, checkoutRequestId),
  });
  if (!payment) {
    // Acknowledge anyway — Safaricom retries on non-200 responses.
    return res.json({ ResultCode: 0, ResultDesc: "Accepted" });
  }

  if (resultCode === 0) {
    const metadata: { Name: string; Value: string | number }[] =
      body.CallbackMetadata?.Item || [];
    const receipt = metadata.find((m) => m.Name === "MpesaReceiptNumber")?.Value;

    await db.update(payments).set({ status: "PAID", providerReference: checkoutRequestId }).where(
      eq(payments.id, payment.id)
    );
    const [updatedOrder] = await db
      .update(orders)
      .set({ paymentStatus: "PAID", status: "CONFIRMED", mpesaReceipt: String(receipt || "") })
      .where(eq(orders.id, payment.orderId))
      .returning();

    if (updatedOrder) {
      broadcastOrderEvent({ type: "order:paid", orderId: updatedOrder.id });
      broadcastOrderEvent({
        type: "order:status_changed",
        orderId: updatedOrder.id,
        status: updatedOrder.status,
      });
    }
  } else {
    await db.update(payments).set({ status: "FAILED" }).where(eq(payments.id, payment.id));
    await db.update(orders).set({ paymentStatus: "FAILED" }).where(eq(orders.id, payment.orderId));
  }

  res.json({ ResultCode: 0, ResultDesc: "Accepted" });
});

export default router;
