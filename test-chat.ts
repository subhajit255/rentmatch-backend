// @ts-ignore
import { io } from "socket.io-client";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { NODE_ENV } from "./src/config/config";

// The secret must match the one used in your chatService and backend.
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// 1. Generate a mock token for testing. In reality, you'd get this from your login API.
// Note: Replace this ObjectId with an actual Member ObjectId from your database if you want perfect DB populated responses.
const mockUserId = new mongoose.Types.ObjectId().toString();

const token = jwt.sign({
    userId: mockUserId,
    userName: "TestUser"
}, JWT_SECRET);

console.log("Mock Token Generated:", token);

const PORT =
    String(NODE_ENV) === "PROD" || String(NODE_ENV) === "LOCAL" || String(NODE_ENV) === "LOCAL_ATLAS"
        ? 4000
        : String(NODE_ENV) === "DEV"
            ? 5015
            : "";
// 2. Connect to the socket server (ensure your server is running on the correct port, default 4000 or 5015)
// Change this if your server is running on 5015
const socket = io(`http://localhost:${PORT}`, {
    auth: {
        token: token
    }
});

// 3. Listen for connection events
socket.on("connect", () => {
    console.log("✅ Successfully connected to Socket.io server with ID:", socket.id);

    // Join a dummy chat room
    const roomId = `room_${mockUserId}_12345`;
    socket.emit("joinChat", { roomId, userId: mockUserId });

    // Send a mock message after 2 seconds
    setTimeout(() => {
        console.log("📨 Sending a test message...");
        socket.emit("sendMessage", {
            roomId: roomId,
            sender: mockUserId,
            receiver: new mongoose.Types.ObjectId().toString(), // Dummy receiver
            content: "Hello from the test script!",
            messageType: "text"
        });
    }, 2000);
});

// 4. Listen for incoming messages back from the server
socket.on("receiveMessage", (message: any) => {
    console.log("📩 Received Message Broadcast from Server:", message);
});

// Listen for connection errors (e.g., Auth failures)
socket.on("connect_error", (err: any) => {
    console.error("❌ Connection Error:", err.message);
});

socket.on("disconnect", () => {
    console.log("🔌 Disconnected from server.");
});
