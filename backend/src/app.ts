import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth";
import menuItemRoutes from "./routes/menuItems";
import orderRoutes from "./routes/orders";
import paymentRoutes from "./routes/payments";
import reservationRoutes from "./routes/reservations";
import loyaltyRoutes from "./routes/loyalty";
import analyticsRoutes from "./routes/analytics";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN || "http://localhost:5173",
      credentials: true,
    })
  );
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "watamu-dishes-backend" });
  });

  app.use("/auth", authRoutes);
  app.use("/menu-items", menuItemRoutes);
  app.use("/orders", orderRoutes);
  app.use("/payments", paymentRoutes);
  app.use("/reservations", reservationRoutes);
  app.use("/loyalty", loyaltyRoutes);
  app.use("/analytics", analyticsRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: "Route not found" });
  });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: "Something went wrong on our end" });
  });

  return app;
}
