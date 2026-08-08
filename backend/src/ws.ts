import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "http";

let wss: WebSocketServer | null = null;

export function attachOrderSocket(server: Server) {
  wss = new WebSocketServer({ server, path: "/ws/orders" });

  wss.on("connection", (socket) => {
    socket.send(JSON.stringify({ type: "connected" }));
  });

  console.log("Order WebSocket server attached at /ws/orders");
}

export type OrderEvent =
  | { type: "order:created"; order: unknown }
  | { type: "order:status_changed"; orderId: string; status: string }
  | { type: "order:paid"; orderId: string };

export function broadcastOrderEvent(event: OrderEvent) {
  if (!wss) return;
  const payload = JSON.stringify(event);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}
