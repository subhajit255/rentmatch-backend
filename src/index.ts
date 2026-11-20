import http from "http";
import * as dotenv from "dotenv";
dotenv.config({ path: __dirname + "/.env" });
import connectDb from "./config/db";
import app from "./app";
import { NODE_ENV } from "./config/config";
import { ChatService } from "./services/chatService/chatService";

// A single bad request (e.g. a throwing socket handler) must not take the whole server down
process.on("unhandledRejection", (reason) => {
	console.error("Unhandled promise rejection:", reason);
});
process.on("uncaughtException", (err) => {
	console.error("Uncaught exception:", err);
});

connectDb().catch((err) => {
	console.error("MongoDB connection failed:", err?.message);
	process.exit(1);
});

export const getIOInstance = () => io;
const httpServer = http.createServer(app);


const io = ChatService(httpServer);

const PORT =
	String(NODE_ENV) === "PROD" || String(NODE_ENV) === "LOCAL" || String(NODE_ENV) === "LOCAL_ATLAS"
		? 4000
		: String(NODE_ENV) === "DEV"
			? 5015
			: "";

const server = httpServer.listen(PORT, () => {
	console.log("info", `\x1b[33m \x1b[1m Server is running in ${NODE_ENV} mode on port ${PORT} \x1b[0m`);
});


