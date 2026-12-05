import { Server, Socket } from "socket.io";
import { Server as HttpServer } from "http";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import MessageModel from "../../model/models/service/chat/messag.model";
import ChatUserPreferenceModel from "../../model/models/service/chat/chatUserPreference.model";
import MemberModel from "../../model/models/usersManagmentModel/member.model";
import { getDetailsByEmail } from "../common/commonFunction.service";

export interface MessageData {
	roomId: string;
	sender: string;
	receiver: string;
	content: string;
	messageType?: "text" | "image" | "file" | "audio" | "video";
	fileUrl?: string;
	repliedTo?: string;
}

export interface JoinRoomData {
	roomId: string;
	userId: string;
}

export interface TypingData {
	roomId: string;
	userId: string;
	isTyping: boolean;
}

export interface ReadReceiptData {
	roomId: string;
	userId: string;
	messageId: string;
}

export interface ReactionData {
	messageId: string;
	userId: string;
	emoji: string;
	roomId: string;
}

export interface DeleteMessageData {
	messageId: string;
	userId: string;
	roomId: string;
}

export interface GetHistoryData {
	roomId: string;
	page?: number;
	limit?: number;
}

export interface UserStatus {
	userId: string;
	online: boolean;
	lastSeen: Date | null;
	userName?: string;
}

export interface MessagePopulated {
	_id: string;
	roomId: string;
	sender: {
		_id: string;
		name: string;
		email: string;
		avatar?: string;
	};
	receiver: {
		_id: string;
		name: string;
		email: string;
		avatar?: string;
	};
	content: string;
	messageType: string;
	fileUrl?: string;
	read: boolean;
	readAt?: Date;
	createdAt: Date;
	reactions: Array<{
		userId: {
			_id: string;
			name: string;
			avatar?: string;
		};
		emoji: string;
		createdAt: Date;
	}>;
	repliedTo?: any;
	deletedAt?: Date;
	deletedBy?: string;
}

export interface ChatHistoryResponse {
	roomId: string;
	messages: MessagePopulated[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		pages: number;
	};
}

export interface NewMessageNotification {
	roomId: string;
	message: MessagePopulated;
	senderOnline: boolean;
	receiverOnline: boolean;
}

export const ChatService = (httpServer: HttpServer): Server => {
	const io = new Server(httpServer, {
		cors: {
			origin: "*",
			// origin: process.env.FRONTEND_URL || "http://localhost:3000",
			methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
			credentials: true
		}
	});

	// Store user's socket IDs and online status
	const userSockets: Map<string, Set<string>> = new Map(); // userId -> Set of socketIds
	const userOnlineStatus: Map<string, { online: boolean; lastSeen: Date; userName?: string }> = new Map();

	io.use(async (socket: Socket & { data: { userId?: string; userName?: string } }, next) => {
		try {
			const token = socket.handshake.auth.token || socket.handshake.query.token;

			if (!token) {
				return next(new Error('Authentication error'));
			}

			if (!process.env.JWT_KEY) {
				return next(new Error('Authentication error'));
			}
			// Same token the REST API issues at login; identity comes from the DB, never from the client
			const decoded = jwt.verify(token as string, process.env.JWT_KEY) as { email?: string };
			const user: any = decoded?.email ? await getDetailsByEmail(decoded.email) : null;
			if (!user?._id || user.is_active === false) {
				return next(new Error('Authentication error'));
			}
			socket.data.userId = String(user._id);
			socket.data.userName = user.user_name || [user.first_name, user.last_name].filter(Boolean).join(" ");

			await MemberModel.findByIdAndUpdate(user._id, { online: true });

			next();
		} catch (error) {
			next(new Error('Authentication error'));
		}
	});

	// Helper function to broadcast online status to all relevant users
	const broadcastUserStatus = (userId: string, online: boolean, userName?: string): void => {
		// Get all rooms this user is part of (their chat rooms)
		const userRooms = Array.from(userSockets.keys())
			.filter(id => id !== userId)
			.map(id => [userId, id].sort().join("-"));

		const status: UserStatus = {
			userId,
			online,
			lastSeen: online ? null : new Date(),
			userName
		};

		// Broadcast to all rooms
		userRooms.forEach(roomId => {
			io.to(roomId).emit("userStatusChanged", status);
		});

		// Also broadcast to all connected clients for global status tracking
		io.emit("globalUserStatusChanged", status);
	};

	io.on("connection", (socket: Socket & { data: { userId?: string; userName?: string } }) => {
		console.log("🔌 New client connected:", socket.id);

		// Authenticated identity only — never trust ids from the handshake query or payloads
		const userId = socket.data?.userId as string;
		const userName = socket.data?.userName as string;
		if (!userId) {
			socket.disconnect(true);
			return;
		}

		// Room ids are "<userA>-<userB>"; a socket may only act inside rooms it belongs to
		const isMember = (roomId: unknown): roomId is string =>
			typeof roomId === "string" && roomId.split("-").includes(userId);

		// Per-packet guard: drop malformed payloads and payloads for foreign rooms, and
		// overwrite any client-supplied identity with the authenticated user.
		socket.use((packet, next) => {
			const [event, data] = packet;
			if (event === "joinRooms") {
				packet[1] = Array.isArray(data) ? data.filter(isMember) : [];
				return next();
			}
			if (!data || typeof data !== "object") return; // drop
			if ("roomId" in data && !isMember(data.roomId)) return; // drop
			if (event === "sendMessage") {
				const other = typeof data.roomId === "string" ? data.roomId.split("-").find((id: string) => id !== userId) : undefined;
				if (!other || data.receiver !== other) return; // drop
				data.sender = userId;
			}
			data.userId = userId;
			next();
		});
		socket.on("error", (err) => console.error(`Socket ${socket.id} error:`, err?.message));

		{
			// Store socket
			if (!userSockets.has(userId)) {
				userSockets.set(userId, new Set());
			}
			userSockets.get(userId)?.add(socket.id);

			// Update online status
			const wasOnline = userOnlineStatus.get(userId)?.online || false;
			userOnlineStatus.set(userId, {
				online: true,
				lastSeen: new Date(),
				userName
			});

			// Join user to their personal room
			socket.join(`user:${userId}`);

			// Broadcast online status if this is their first connection
			if (!wasOnline) {
				broadcastUserStatus(userId, true, userName);
				console.log(`👤 User ${userId} (${userName}) is now ONLINE`);
			}

			console.log(`👤 User ${userId} connected with socket ${socket.id} (Total sockets: ${userSockets.get(userId)?.size})`);
		}

		// Handle joining chat rooms
		socket.on("joinRooms", (roomIds: string[]) => {
			roomIds.forEach(roomId => {
				socket.join(roomId);
				console.log(`Socket ${socket.id} joined room: ${roomId}`);
			});
		});

		// Handle joining a specific chat room
		socket.on("joinChat", (data: JoinRoomData) => {
			const { roomId, userId } = data;
			socket.join(roomId);

			// Send current online status of the other user
			const otherUserId = roomId.split("-").find(id => id !== userId);
			if (otherUserId) {
				const otherUserStatus = userOnlineStatus.get(otherUserId);
				if (otherUserStatus) {
					socket.emit("userStatusChanged", {
						userId: otherUserId,
						online: otherUserStatus.online,
						lastSeen: otherUserStatus.lastSeen,
						userName: otherUserStatus.userName
					} as UserStatus);
				}
			}

			// Notify others in the room
			socket.to(roomId).emit("userJoined", {
				userId,
				socketId: socket.id,
				timestamp: new Date()
			});

			console.log(`User ${userId} joined room: ${roomId}`);
		});

		// Handle sending messages
		socket.on("sendMessage", async (messageData: MessageData) => {
			try {
				const { roomId, sender, receiver, content, messageType = "text", fileUrl, repliedTo } = messageData;

				// Validate required fields
				if (!roomId || !sender || !receiver || !content) {
					socket.emit("messageError", { error: "Missing required fields" });
					return;
				}

				const blockedPref = await ChatUserPreferenceModel.findOne({
					is_blocked: true,
					$or: [
						{ user_id: sender, target_user_id: receiver },
						{ user_id: receiver, target_user_id: sender }
					]
				}).lean();

				if (blockedPref) {
					socket.emit("messageError", { error: "Messaging is blocked between these users" });
					return;
				}

				// Create and save message to database
				const newMessage = new MessageModel({
					roomId,
					sender: new mongoose.Types.ObjectId(sender),
					receiver: new mongoose.Types.ObjectId(receiver),
					content,
					messageType,
					fileUrl,
					repliedTo: repliedTo ? new mongoose.Types.ObjectId(repliedTo) : null,
					read: false,
					createdAt: new Date()
				});

				await newMessage.save();

				// Populate sender and receiver details
				const populatedMessage = await MessageModel.findById(newMessage._id).lean()
					.populate({
						path: "sender",
						select: "username name email avatar"
					})
					.populate({
						path: "receiver",
						select: "username name email avatar"
					})
					.populate({
						path: "repliedTo"
					})
					.populate({
						path: "reactions.userId",
						select: "username name email avatar"
					})
					.lean() as unknown as MessagePopulated;

				// Emit to everyone in the room including sender
				io.to(roomId).emit("receiveMessage", populatedMessage);

				// Check if receiver is online
				const receiverOnline = userOnlineStatus.get(receiver)?.online || false;
				const senderOnline = userOnlineStatus.get(sender)?.online || false;

				// Emit to receiver's personal room with notification flag
				const notification: NewMessageNotification = {
					roomId,
					message: populatedMessage,
					senderOnline,
					receiverOnline
				};

				io.to(`user:${receiver}`).emit("newMessageNotification", notification);

				console.log(`📨 Message sent in room ${roomId}: ${content.substring(0, 50)}...`);
			} catch (error) {
				console.error("Error saving message:", error);
				socket.emit("messageError", { error: "Failed to send message" });
			}
		});

		// Handle typing indicators
		socket.on("typing", (data: TypingData) => {
			const { roomId, userId, isTyping } = data;
			socket.to(roomId).emit("userTyping", { userId, isTyping });
		});

		// Handle message read receipts
		socket.on("markAsRead", async (data: ReadReceiptData) => {
			try {
				const { roomId, userId, messageId } = data;

				// Only the receiver can mark a message in this room as read
				await MessageModel.updateOne({ _id: messageId, roomId, receiver: userId }, {
					read: true,
					readAt: new Date()
				});

				// Notify others in the room
				io.to(roomId).emit("messageRead", {
					messageId,
					userId,
					roomId,
					readAt: new Date()
				});
			} catch (error) {
				console.error("Error marking message as read:", error);
			}
		});

		// Handle fetching chat history
		socket.on("getChatHistory", async (data: GetHistoryData) => {
			try {
				const { roomId, page = 1, limit = 50 } = data;
				const skip = (page - 1) * limit;

				const messages = await MessageModel.find({ roomId, deletedAt: null })
					.sort({ createdAt: -1 })
					.skip(skip)
					.limit(limit)
					.populate("sender", "username name email avatar")
					.populate("receiver", "username name email avatar")
					.populate("repliedTo")
					.populate("reactions.userId", "username name email avatar")
					.lean() as unknown as MessagePopulated[];

				const total = await MessageModel.countDocuments({ roomId, deletedAt: null });

				const response: ChatHistoryResponse = {
					roomId,
					messages: messages.reverse(),
					pagination: {
						page,
						limit,
						total,
						pages: Math.ceil(total / limit)
					}
				};

				socket.emit("chatHistory", response);
			} catch (error) {
				console.error("Error fetching chat history:", error);
				socket.emit("messageError", { error: "Failed to fetch chat history" });
			}
		});

		// Handle message reactions
		socket.on("addReaction", async (data: ReactionData) => {
			try {
				const { messageId, userId, emoji, roomId } = data;

				const message = await MessageModel.findOne({ _id: messageId, roomId });
				if (!message) return;

				const messageDoc = message as any;
				const existingReactionIndex = messageDoc.reactions?.findIndex(
					(r: any) => r.userId.toString() === userId && r.emoji === emoji
				) ?? -1;

				if (existingReactionIndex > -1) {
					// Remove reaction if exists
					messageDoc.reactions.splice(existingReactionIndex, 1);
				} else {
					// Add new reaction
					if (!messageDoc.reactions) messageDoc.reactions = [];
					messageDoc.reactions.push({
						userId: new mongoose.Types.ObjectId(userId),
						emoji,
						createdAt: new Date()
					});
				}

				await message.save();

				// Get updated message with populated reactions
				const updatedMessage = await MessageModel.findById(messageId)
					.populate("reactions.userId", "name email avatar")
					.lean();

				// Broadcast updated reactions to room
				io.to(roomId).emit("messageReactionUpdated", {
					messageId,
					reactions: updatedMessage?.reactions || []
				});
			} catch (error) {
				console.error("Error adding reaction:", error);
			}
		});

		// Handle message deletion
		socket.on("deleteMessage", async (data: DeleteMessageData) => {
			try {
				const { messageId, userId, roomId } = data;

				// Only the sender can delete their own message
				const deleted = await MessageModel.findOneAndUpdate({ _id: messageId, roomId, sender: userId }, {
					deletedAt: new Date(),
					deletedBy: new mongoose.Types.ObjectId(userId)
				});
				if (!deleted) return;

				io.to(roomId).emit("messageDeleted", {
					messageId,
					userId,
					roomId,
					deletedAt: new Date()
				});
			} catch (error) {
				console.error("Error deleting message:", error);
			}
		});

		// Handle disconnection
		socket.on("disconnect", () => {
			console.log("🔌 Client disconnected:", socket.id);

			if (userId) {
				// Remove socket from userSockets
				const userSocketIds = userSockets.get(userId);
				if (userSocketIds) {
					userSocketIds.delete(socket.id);

					// If no more sockets for this user, they're offline
					if (userSocketIds.size === 0) {
						userSockets.delete(userId);
						const userInfo = userOnlineStatus.get(userId);
						userOnlineStatus.set(userId, {
							online: false,
							lastSeen: new Date(),
							userName: userInfo?.userName
						});

						// Broadcast offline status
						broadcastUserStatus(userId, false, userInfo?.userName);
						MemberModel.findByIdAndUpdate(userId, { online: false, lastSeen: new Date() }).catch(err => console.error("Error setting offline:", err));
						console.log(`👤 User ${userId} is now OFFLINE`);
					} else {
						console.log(`👤 User ${userId} still has ${userSocketIds.size} active sockets`);
					}
				}
			}
		});
	});
	return io;
};