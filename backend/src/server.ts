import "dotenv/config";
import http from "http";
import { createApp } from "./app";
import { attachOrderSocket } from "./ws";

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;
const app = createApp();
const server = http.createServer(app);

attachOrderSocket(server);

server.listen(PORT, () => {
  console.log(`Watamu Dishes API listening on http://localhost:${PORT}`);
});
