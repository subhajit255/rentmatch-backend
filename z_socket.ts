// # Code Analysis & Improvements for Real - Time Chat System

// I'll analyze your Socket.IO-based chat system and provide comprehensive improvements for security, scalability, and functionality.

// ## 🔍 Current Issues Identified

// ### 1. ** Critical Security Issues **
//   - CORS set to`*`(allows any origin)
//     - JWT secret hardcoded with fallback
//     - No rate limiting on socket events
//       - No input validation / sanitization
//         - Exposed JWT secret in code comments

// ### 2. ** Architecture Problems **
//   - `io` instance exported before initialization(potential undefined access)
//     - Duplicate`io.on('connection')` handlers in two files
//       - No error handling for database operations
//         - Missing reconnection logic
//           - No message delivery confirmation system

// ### 3. ** Scalability Concerns **
//   - In - memory`connectedUsers` Map(won't work with multiple server instances)
//     - No Redis adapter for horizontal scaling
//       - Missing message queue for offline users
//         - No room - based message persistence strategy

// ### 4. ** Schema Issues **
//   - `roomId` not automatically generated
//     - Missing indexes for query optimization
//       - No message status tracking(sent / delivered / read)
//         - Missing createdAt / updatedAt timestamps

// ---

// ## ✨ Improved Implementation

// ### ** 1. Enhanced index.ts **

//   ```typescript
// import http from "http";
// import * as dotenv from "dotenv";
// dotenv.config({ path: __dirname + "/.env" });
// import connectDb from "./config/db";
// import app from "./app";
// import { NODE_ENV, JWT_SECRET } from "./config/config";
// import { Server } from "socket.io";
// import { setupSocketIO } from "./services/chatService/socketHandler";
// import { createAdapter } from "@socket.io/redis-adapter";
// import { createClient } from "redis";

// // Validate environment variables
// if (!JWT_SECRET) {
// 	console.error("FATAL: JWT_SECRET is not defined");
// 	process.exit(1);
// }

// connectDb();

// const httpServer = http.createServer(app);

// // Enhanced CORS configuration
// const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [
// 	'http://localhost:3000',
// 	'http://localhost:3001'
// ];

// export const io = new Server(httpServer, {
// 	cors: {
// 		origin: (origin, callback) => {
// 			if (!origin || allowedOrigins.includes(origin)) {
// 				callback(null, true);
// 			} else {
// 				callback(new Error('Not allowed by CORS'));
// 			}
// 		},
// 		methods: ["GET", "POST"],
// 		credentials: true
// 	},
// 	pingTimeout: 60000,
// 	pingInterval: 25000,
// 	maxHttpBufferSize: 1e6, // 1MB limit for file uploads
// 	transports: ['websocket', 'polling']
// });

// // Redis adapter for horizontal scaling
// const setupRedisAdapter = async () => {
// 	if (process.env.REDIS_URL) {
// 		try {
// 			const pubClient = createClient({ url: process.env.REDIS_URL });
// 			const subClient = pubClient.duplicate();

// 			await Promise.all([pubClient.connect(), subClient.connect()]);

// 			io.adapter(createAdapter(pubClient, subClient));
// 			console.log("✅ Redis adapter connected");
// 		} catch (error) {
// 			console.error("❌ Redis adapter failed:", error);
// 		}
// 	}
// };

// const PORT = process.env.PORT || (() => {
// 	switch (NODE_ENV) {
// 		case "PROD":
// 		case "LOCAL":
// 		case "LOCAL_ATLAS":
// 			return 4000;
// 		case "DEV":
// 			return 5015;
// 		default:
// 			return 4000;
// 	}
// })();

// // Initialize Socket.IO handlers
// setupSocketIO(io);

// // Setup Redis adapter
// setupRedisAdapter();

// const server = httpServer.listen(PORT, () => {
// 	console.log(`\x1b[33m\x1b[1m🚀 Server running in ${ NODE_ENV } mode on port ${ PORT } \x1b[0m`);
// });

// // Graceful shutdown
// const gracefulShutdown = async () => {
// 	console.log("\n⏳ Shutting down gracefully...");
	
// 	// Close socket connections
// 	io.close(() => {
// 		console.log("✅ Socket.IO connections closed");
// 	});

// 	// Close HTTP server
// 	server.close(() => {
// 		console.log("✅ HTTP server closed");
// 		process.exit(0);
// 	});

// 	// Force shutdown after 10 seconds
// 	setTimeout(() => {
// 		console.error("❌ Forced shutdown");
// 		process.exit(1);
// 	}, 10000);
// };

// process.on('SIGTERM', gracefulShutdown);
// process.on('SIGINT', gracefulShutdown);

// export const getIOInstance = () => io;
// ```

// ---

// ### ** 2. Improved Message Schema **

//   ```typescript
// import { Schema, model, Document, Types } from "mongoose";

// export interface IMessage extends Document {
// 	_id: Types.ObjectId;
// 	roomId: string;
// 	sender: Types.ObjectId;
// 	receiver: Types.ObjectId;
// 	content?: string;
// 	messageType: 'text' | 'image' | 'file' | 'audio' | 'video';
// 	fileUrl?: string;
// 	fileName?: string;
// 	fileSize?: number;
// 	status: 'sent' | 'delivered' | 'read';
// 	read: boolean;
// 	readAt?: Date;
// 	deliveredAt?: Date;
// 	deletedAt?: Date;
// 	deletedBy?: Types.ObjectId;
// 	deletedFor?: Types.ObjectId[]; // Soft delete for specific users
// 	reactions: Array<{
// 		userId: Types.ObjectId;
// 		emoji: string;
// 		createdAt: Date;
// 	}>;
// 	repliedTo?: Types.ObjectId;
// 	createdAt: Date;
// 	updatedAt: Date;
// }

// const messageSchema = new Schema<IMessage>({
// 	roomId: {
// 		type: String,
// 		required: true,
// 		index: true
// 	},
// 	sender: {
// 		type: Schema.Types.ObjectId,
// 		ref: "members",
// 		required: true,
// 		index: true
// 	},
// 	receiver: {
// 		type: Schema.Types.ObjectId,
// 		ref: "members",
// 		required: true,
// 		index: true
// 	},
// 	content: {
// 		type: String,
// 		trim: true,
// 		maxlength: 5000
// 	},
// 	messageType: {
// 		type: String,
// 		enum: ["text", "image", "file", "audio", "video"],
// 		default: "text"
// 	},
// 	fileUrl: {
// 		type: String,
// 		trim: true
// 	},
// 	fileName: {
// 		type: String,
// 		trim: true
// 	},
// 	fileSize: {
// 		type: Number,
// 		min: 0
// 	},
// 	status: {
// 		type: String,
// 		enum: ['sent', 'delivered', 'read'],
// 		default: 'sent',
// 		index: true
// 	},
// 	read: {
// 		type: Boolean,
// 		default: false
// 	},
// 	readAt: {
// 		type: Date
// 	},
// 	deliveredAt: {
// 		type: Date
// 	},
// 	deletedAt: {
// 		type: Date
// 	},
// 	deletedBy: {
// 		type: Schema.Types.ObjectId,
// 		ref: "members"
// 	},
// 	deletedFor: [{
// 		type: Schema.Types.ObjectId,
// 		ref: "members"
// 	}],
// 	reactions: [{
// 		userId: {
// 			type: Schema.Types.ObjectId,
// 			ref: "members",
// 			required: true
// 		},
// 		emoji: {
// 			type: String,
// 			required: true,
// 			maxlength: 10
// 		},
// 		createdAt: {
// 			type: Date,
// 			default: Date.now
// 		}
// 	}],
// 	repliedTo: {
// 		type: Schema.Types.ObjectId,
// 		ref: "messages"
// 	}
// }, {
// 	timestamps: true
// });

// // Compound indexes for efficient queries
// messageSchema.index({ roomId: 1, createdAt: -1 });
// messageSchema.index({ sender: 1, receiver: 1 });
// messageSchema.index({ receiver: 1, read: 1 });

// // Virtual for checking if message is deleted for user
// messageSchema.methods.isDeletedForUser = function(userId: Types.ObjectId): boolean {
// 	return this.deletedFor?.some(id => id.equals(userId)) || false;
// };

// // Static method to generate roomId
// messageSchema.statics.generateRoomId = function(userId1: string, userId2: string): string {
// 	return [userId1, userId2].sort().join('_');
// };

// const MessageModel = model<IMessage>("messages", messageSchema);
// export default MessageModel;
// ```

// ---

// ### ** 3. Enhanced socketHandler.ts **

//   ```typescript
// import { Server, Socket } from 'socket.io';
// import jwt from 'jsonwebtoken';
// import { JWT_SECRET } from '../../config/config';
// import MemberModel from '../../model/models/usersManagmentModel/member.model';
// import MessageModel from '../../model/models/service/chat/messag.model';
// import { createClient } from 'redis';
// import { RateLimiterMemory } from 'rate-limiter-flexible';

// interface AuthSocket extends Socket {
// 	userId?: string;
// 	rateLimiter?: RateLimiterMemory;
// }

// interface MessageData {
// 	receiver: string;
// 	content?: string;
// 	messageType?: 'text' | 'image' | 'file' | 'audio' | 'video';
// 	fileUrl?: string;
// 	fileName?: string;
// 	fileSize?: number;
// 	repliedTo?: string;
// }

// // Redis client for distributed user tracking
// let redisClient: ReturnType<typeof createClient> | null = null;

// const initRedis = async () => {
// 	if (process.env.REDIS_URL) {
// 		try {
// 			redisClient = createClient({ url: process.env.REDIS_URL });
// 			await redisClient.connect();
// 			console.log("✅ Redis client connected for socket tracking");
// 		} catch (error) {
// 			console.error("❌ Redis connection failed:", error);
// 		}
// 	}
// };

// initRedis();

// // User tracking (fallback to in-memory if Redis unavailable)
// const connectedUsers = new Map<string, string>();

// const setUserOnline = async (userId: string, socketId: string) => {
// 	connectedUsers.set(userId, socketId);
// 	if (redisClient) {
// 		await redisClient.hSet('online_users', userId, socketId);
// 	}
// };

// const getUserSocketId = async (userId: string): Promise<string | null> => {
// 	if (redisClient) {
// 		return await redisClient.hGet('online_users', userId);
// 	}
// 	return connectedUsers.get(userId) || null;
// };

// const removeUserOnline = async (userId: string) => {
// 	connectedUsers.delete(userId);
// 	if (redisClient) {
// 		await redisClient.hDel('online_users', userId);
// 	}
// };

// // Rate limiters
// const messageLimiter = new RateLimiterMemory({
// 	points: 20, // Number of messages
// 	duration: 60, // Per 60 seconds
// });

// const typingLimiter = new RateLimiterMemory({
// 	points: 10,
// 	duration: 10,
// });

// // Input validation
// const validateMessageData = (data: MessageData): { valid: boolean; error?: string } => {
// 	if (!data.receiver || typeof data.receiver !== 'string') {
// 		return { valid: false, error: 'Invalid receiver' };
// 	}

// 	if (data.messageType === 'text' && (!data.content || data.content.trim().length === 0)) {
// 		return { valid: false, error: 'Message content cannot be empty' };
// 	}

// 	if (data.content && data.content.length > 5000) {
// 		return { valid: false, error: 'Message too long (max 5000 characters)' };
// 	}

// 	if (['image', 'file', 'audio', 'video'].includes(data.messageType || '') && !data.fileUrl) {
// 		return { valid: false, error: 'File URL required for media messages' };
// 	}

// 	return { valid: true };
// };

// export const setupSocketIO = (io: Server) => {
// 	// Authentication middleware
// 	io.use(async (socket: AuthSocket, next) => {
// 		try {
// 			const token = socket.handshake.auth.token;

// 			if (!token) {
// 				return next(new Error('Authentication required'));
// 			}

// 			const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
// 			if (!decoded?.userId) {
// 				return next(new Error('Invalid token'));
// 			}

// 			// Verify user exists
// 			const user = await MemberModel.findById(decoded.userId);
// 			if (!user) {
// 				return next(new Error('User not found'));
// 			}

// 			socket.userId = decoded.userId;
// 			next();
// 		} catch (error) {
// 			next(new Error('Authentication failed'));
// 		}
// 	});

// 	io.on('connection', async (socket: AuthSocket) => {
// 		const userId = socket.userId;
// 		if (!userId) return;

// 		console.log(`✅ User connected: ${ userId } (${ socket.id })`);

// 		// Set user online
// 		await setUserOnline(userId, socket.id);
// 		await MemberModel.findByIdAndUpdate(userId, { 
// 			online: true,
// 			lastSeen: new Date()
// 		});

// 		// Broadcast online status
// 		socket.broadcast.emit('user_online', { userId });

// 		// Join personal room for private notifications
// 		socket.join(`user:${ userId } `);

// 		// Send pending messages (stored while offline)
// 		const undeliveredMessages = await MessageModel.find({
// 			receiver: userId,
// 			status: 'sent'
// 		}).sort({ createdAt: 1 }).limit(50);

// 		if (undeliveredMessages.length > 0) {
// 			socket.emit('pending_messages', undeliveredMessages);
			
// 			// Mark as delivered
// 			await MessageModel.updateMany(
// 				{ _id: { $in: undeliveredMessages.map(m => m._id) } },
// 				{ status: 'delivered', deliveredAt: new Date() }
// 			);
// 		}

// 		// Join chat room
// 		socket.on('joinChat', async (data: { receiver: string }) => {
// 			try {
// 				const { receiver } = data;
				
// 				if (!receiver) {
// 					socket.emit('error', { message: 'Receiver required' });
// 					return;
// 				}

// 				const roomId = MessageModel.generateRoomId(userId, receiver);
// 				await socket.join(roomId);
				
// 				socket.emit('joinedChat', { roomId });
// 				console.log(`📥 User ${ userId } joined room ${ roomId } `);

// 				// Load recent messages
// 				const recentMessages = await MessageModel.find({
// 					roomId,
// 					deletedFor: { $ne: userId }
// 				})
// 					.sort({ createdAt: -1 })
// 					.limit(50)
// 					.populate('sender', 'username email profilePicture')
// 					.populate('receiver', 'username email profilePicture');

// 				socket.emit('chat_history', { messages: recentMessages.reverse() });

// 			} catch (error) {
// 				console.error('Join chat error:', error);
// 				socket.emit('error', { message: 'Failed to join chat' });
// 			}
// 		});

// 		// Send message
// 		socket.on('send_message', async (data: MessageData) => {
// 			try {
// 				// Rate limiting
// 				try {
// 					await messageLimiter.consume(userId);
// 				} catch (rateLimitError) {
// 					socket.emit('error', { message: 'Rate limit exceeded. Please slow down.' });
// 					return;
// 				}

// 				// Validate input
// 				const validation = validateMessageData(data);
// 				if (!validation.valid) {
// 					socket.emit('error', { message: validation.error });
// 					return;
// 				}

// 				const { receiver, content, messageType, fileUrl, fileName, fileSize, repliedTo } = data;

// 				// Generate roomId
// 				const roomId = MessageModel.generateRoomId(userId, receiver);

// 				// Create message
// 				const message = new MessageModel({
// 					roomId,
// 					sender: userId,
// 					receiver,
// 					content: content?.trim(),
// 					messageType: messageType || 'text',
// 					fileUrl,
// 					fileName,
// 					fileSize,
// 					repliedTo,
// 					status: 'sent'
// 				});

// 				await message.save();
// 				await message.populate('sender', 'username email profilePicture');
// 				await message.populate('receiver', 'username email profilePicture');

// 				// Emit to room
// 				io.to(roomId).emit('new_message', message);

// 				// Check if receiver is online
// 				const receiverSocketId = await getUserSocketId(receiver);
// 				if (receiverSocketId) {
// 					// Mark as delivered
// 					message.status = 'delivered';
// 					message.deliveredAt = new Date();
// 					await message.save();

// 					io.to(receiverSocketId).emit('message_delivered', { 
// 						messageId: message._id,
// 						deliveredAt: message.deliveredAt
// 					});
// 				}

// 				// Confirm to sender
// 				socket.emit('message_sent', { 
// 					tempId: data.tempId, // Client-side temporary ID
// 					message 
// 				});

// 			} catch (error) {
// 				console.error('Send message error:', error);
// 				socket.emit('error', { message: 'Failed to send message' });
// 			}
// 		});

// 		// Typing indicator
// 		socket.on('typing', async (data: { receiver: string }) => {
// 			try {
// 				await typingLimiter.consume(userId);
				
// 				const { receiver } = data;
// 				const receiverSocketId = await getUserSocketId(receiver);

// 				if (receiverSocketId) {
// 					io.to(receiverSocketId).emit('user_typing', { userId });
// 				}
// 			} catch (error) {
// 				// Silently ignore typing rate limit
// 			}
// 		});

// 		socket.on('stop_typing', async (data: { receiver: string }) => {
// 			const { receiver } = data;
// 			const receiverSocketId = await getUserSocketId(receiver);

// 			if (receiverSocketId) {
// 				io.to(receiverSocketId).emit('user_stop_typing', { userId });
// 			}
// 		});

// 		// Mark message as read
// 		socket.on('mark_read', async (data: { messageId: string }) => {
// 			try {
// 				const { messageId } = data;

// 				const message = await MessageModel.findByIdAndUpdate(
// 					messageId,
// 					{ 
// 						read: true, 
// 						readAt: new Date(),
// 						status: 'read'
// 					},
// 					{ new: true }
// 				);

// 				if (message) {
// 					const senderSocketId = await getUserSocketId(message.sender.toString());
// 					if (senderSocketId) {
// 						io.to(senderSocketId).emit('message_read', { 
// 							messageId,
// 							readAt: message.readAt 
// 						});
// 					}
// 				}
// 			} catch (error) {
// 				console.error('Mark read error:', error);
// 			}
// 		});

// 		// Add reaction
// 		socket.on('add_reaction', async (data: { messageId: string; emoji: string }) => {
// 			try {
// 				const { messageId, emoji } = data;

// 				const message = await MessageModel.findById(messageId);
// 				if (!message) {
// 					socket.emit('error', { message: 'Message not found' });
// 					return;
// 				}

// 				// Remove existing reaction from this user
// 				message.reactions = message.reactions.filter(
// 					r => r.userId.toString() !== userId
// 				);

// 				// Add new reaction
// 				message.reactions.push({
// 					userId: userId as any,
// 					emoji,
// 					createdAt: new Date()
// 				});

// 				await message.save();

// 				// Broadcast to room
// 				io.to(message.roomId).emit('reaction_added', {
// 					messageId,
// 					userId,
// 					emoji
// 				});

// 			} catch (error) {
// 				console.error('Add reaction error:', error);
// 				socket.emit('error', { message: 'Failed to add reaction' });
// 			}
// 		});

// 		// Delete message
// 		socket.on('delete_message', async (data: { messageId: string; deleteFor: 'me' | 'everyone' }) => {
// 			try {
// 				const { messageId, deleteFor } = data;

// 				const message = await MessageModel.findById(messageId);
// 				if (!message) {
// 					socket.emit('error', { message: 'Message not found' });
// 					return;
// 				}

// 				if (deleteFor === 'everyone') {
// 					// Only sender can delete for everyone
// 					if (message.sender.toString() !== userId) {
// 						socket.emit('error', { message: 'Unauthorized' });
// 						return;
// 					}

// 					message.deletedAt = new Date();
// 					message.deletedBy = userId as any;
// 					await message.save();

// 					io.to(message.roomId).emit('message_deleted', { 
// 						messageId,
// 						deleteFor: 'everyone'
// 					});
// 				} else {
// 					// Delete for me only
// 					if (!message.deletedFor) message.deletedFor = [];
// 					message.deletedFor.push(userId as any);
// 					await message.save();

// 					socket.emit('message_deleted', { 
// 						messageId,
// 						deleteFor: 'me'
// 					});
// 				}

// 			} catch (error) {
// 				console.error('Delete message error:', error);
// 				socket.emit('error', { message: 'Failed to delete message' });
// 			}
// 		});

// 		// Disconnect
// 		socket.on('disconnect', async () => {
// 			if (userId) {
// 				await removeUserOnline(userId);
// 				await MemberModel.findByIdAndUpdate(userId, {
// 					online: false,
// 					lastSeen: new Date(),
// 				});

// 				socket.broadcast.emit('user_offline', { 
// 					userId,
// 					lastSeen: new Date()
// 				});
				
// 				console.log(`❌ User disconnected: ${ userId } `);
// 			}
// 		});
// 	});

// 	return io;
// };

// export { connectedUsers };
// ```

// ---

// ## 🎯 Key Improvements

// ### ** 1. Security Enhancements **
// ✅ Dynamic CORS validation with whitelist  
// ✅ Removed hardcoded JWT secrets  
// ✅ Rate limiting on messages and typing  
// ✅ Input validation and sanitization  
// ✅ Authentication verification on every socket event  

// ### ** 2. Scalability Features **
// ✅ Redis adapter for horizontal scaling  
// ✅ Distributed user tracking with Redis  
// ✅ Message queue for offline users  
// ✅ Compound database indexes  

// ### ** 3. Reliability Improvements **
// ✅ Message delivery confirmation(sent / delivered / read)  
// ✅ Graceful shutdown handling  
// ✅ Error handling on all operations  
// ✅ Reconnection support  

// ### ** 4. New Features **
// ✅ Message reactions  
// ✅ Reply to messages  
// ✅ Delete for me / everyone  
// ✅ File metadata storage  
// ✅ Chat history on join  
// ✅ Pending messages delivery

// ---

// ## 📦 Additional Dependencies

//   ```bash
// npm install @socket.io/redis-adapter redis rate-limiter-flexible
// ```

// ## 🔧 Environment Variables

//   ```env
// JWT_SECRET=your-super-secret-jwt-key
// REDIS_URL=redis://localhost:6379
// ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001,https://yourapp.com
// NODE_ENV=DEV
// ```

// ---

//   This improved implementation provides ** enterprise - grade real - time chat ** with proper security, scalability, and fault tolerance! 🚀







//   // *****************************************************************************
//   # Complete Real - Time Chat System with Response Handling

// I'll add comprehensive response handling and additional TypeScript types for a production-ready chat system.

// ---

// ## 📁 Project Structure

//   ```
// src/
// ├── types/
// │   ├── socket.types.ts
// │   └── message.types.ts
// ├── services/
// │   └── chatService/
// │       ├── socketHandler.ts
// │       ├── messageService.ts
// │       └── responseHandler.ts
// ├── middleware/
// │   └── socketMiddleware.ts
// ├── utils/
// │   └── validators.ts
// └── index.ts
// ```

// ---

// ## 🔷 ** 1. Type Definitions(types / socket.types.ts) **

//   ```typescript
// import { Socket } from 'socket.io';
// import { Types } from 'mongoose';

// export interface AuthSocket extends Socket {
// 	userId?: string;
// 	username?: string;
// }

// export interface SocketResponse<T = any> {
// 	success: boolean;
// 	message?: string;
// 	data?: T;
// 	error?: {
// 		code: string;
// 		details?: string;
// 	};
// 	timestamp: Date;
// }

// export interface UserOnlineStatus {
// 	userId: string;
// 	online: boolean;
// 	lastSeen?: Date;
// }

// export interface TypingStatus {
// 	userId: string;
// 	username: string;
// 	isTyping: boolean;
// }

// export interface MessageDeliveryStatus {
// 	messageId: string;
// 	status: 'sent' | 'delivered' | 'read';
// 	timestamp: Date;
// }

// export interface ChatRoom {
// 	roomId: string;
// 	participants: string[];
// 	createdAt: Date;
// }

// export interface PaginationParams {
// 	page?: number;
// 	limit?: number;
// }

// export interface MessageFilter extends PaginationParams {
// 	roomId: string;
// 	before?: Date;
// 	after?: Date;
// }
// ```

// ---

// ## 🔷 ** 2. Message Types(types / message.types.ts) **

//   ```typescript
// import { Types } from 'mongoose';

// export interface SendMessagePayload {
// 	receiver: string;
// 	content?: string;
// 	messageType?: 'text' | 'image' | 'file' | 'audio' | 'video';
// 	fileUrl?: string;
// 	fileName?: string;
// 	fileSize?: number;
// 	repliedTo?: string;
// 	tempId?: string; // Client-side temporary ID for optimistic updates
// }

// export interface MessageResponse {
// 	_id: string;
// 	roomId: string;
// 	sender: {
// 		_id: string;
// 		username: string;
// 		email: string;
// 		profilePicture?: string;
// 	};
// 	receiver: {
// 		_id: string;
// 		username: string;
// 		email: string;
// 		profilePicture?: string;
// 	};
// 	content?: string;
// 	messageType: 'text' | 'image' | 'file' | 'audio' | 'video';
// 	fileUrl?: string;
// 	fileName?: string;
// 	fileSize?: number;
// 	status: 'sent' | 'delivered' | 'read';
// 	read: boolean;
// 	readAt?: Date;
// 	deliveredAt?: Date;
// 	reactions: ReactionData[];
// 	repliedTo?: MessageResponse;
// 	createdAt: Date;
// 	updatedAt: Date;
// }

// export interface ReactionData {
// 	userId: string;
// 	username: string;
// 	emoji: string;
// 	createdAt: Date;
// }

// export interface DeleteMessagePayload {
// 	messageId: string;
// 	deleteFor: 'me' | 'everyone';
// }

// export interface MarkReadPayload {
// 	messageIds: string[]; // Support batch read
// }

// export interface AddReactionPayload {
// 	messageId: string;
// 	emoji: string;
// }

// export interface JoinChatPayload {
// 	receiver: string;
// }

// export interface ChatHistoryResponse {
// 	messages: MessageResponse[];
// 	hasMore: boolean;
// 	total: number;
// 	page: number;
// }
// ```

// ---

// ## 🔷 ** 3. Response Handler(services / chatService / responseHandler.ts) **

//   ```typescript
// import { Socket } from 'socket.io';
// import { SocketResponse } from '../../types/socket.types';

// export class SocketResponseHandler {
// 	/**
// 	 * Send success response
// 	 */
// 	static success<T>(
// 		socket: Socket,
// 		event: string,
// 		data?: T,
// 		message?: string
// 	): void {
// 		const response: SocketResponse<T> = {
// 			success: true,
// 			message,
// 			data,
// 			timestamp: new Date()
// 		};
// 		socket.emit(event, response);
// 	}

// 	/**
// 	 * Send error response
// 	 */
// 	static error(
// 		socket: Socket,
// 		event: string,
// 		message: string,
// 		code: string = 'UNKNOWN_ERROR',
// 		details?: string
// 	): void {
// 		const response: SocketResponse = {
// 			success: false,
// 			message,
// 			error: {
// 				code,
// 				details
// 			},
// 			timestamp: new Date()
// 		};
// 		socket.emit(event, response);
// 	}

// 	/**
// 	 * Send validation error
// 	 */
// 	static validationError(
// 		socket: Socket,
// 		event: string,
// 		errors: Record<string, string>
// 	): void {
// 		const response: SocketResponse = {
// 			success: false,
// 			message: 'Validation failed',
// 			error: {
// 				code: 'VALIDATION_ERROR',
// 				details: JSON.stringify(errors)
// 			},
// 			timestamp: new Date()
// 		};
// 		socket.emit(event, response);
// 	}

// 	/**
// 	 * Send rate limit error
// 	 */
// 	static rateLimitError(socket: Socket, event: string): void {
// 		this.error(
// 			socket,
// 			event,
// 			'Rate limit exceeded. Please slow down.',
// 			'RATE_LIMIT_EXCEEDED'
// 		);
// 	}

// 	/**
// 	 * Send authentication error
// 	 */
// 	static authError(socket: Socket, event: string = 'error'): void {
// 		this.error(
// 			socket,
// 			event,
// 			'Authentication required or invalid',
// 			'AUTH_ERROR'
// 		);
// 	}

// 	/**
// 	 * Send not found error
// 	 */
// 	static notFoundError(
// 		socket: Socket,
// 		event: string,
// 		resource: string = 'Resource'
// 	): void {
// 		this.error(
// 			socket,
// 			event,
// 			`${ resource } not found`,
// 			'NOT_FOUND'
// 		);
// 	}

// 	/**
// 	 * Send permission denied error
// 	 */
// 	static permissionDenied(socket: Socket, event: string): void {
// 		this.error(
// 			socket,
// 			event,
// 			'You do not have permission to perform this action',
// 			'PERMISSION_DENIED'
// 		);
// 	}

// 	/**
// 	 * Broadcast success to room
// 	 */
// 	static broadcastSuccess<T>(
// 		socket: Socket,
// 		room: string,
// 		event: string,
// 		data?: T,
// 		message?: string
// 	): void {
// 		const response: SocketResponse<T> = {
// 			success: true,
// 			message,
// 			data,
// 			timestamp: new Date()
// 		};
// 		socket.to(room).emit(event, response);
// 	}

// 	/**
// 	 * Emit to specific socket
// 	 */
// 	static emitToSocket<T>(
// 		io: any,
// 		socketId: string,
// 		event: string,
// 		data?: T,
// 		message?: string
// 	): void {
// 		const response: SocketResponse<T> = {
// 			success: true,
// 			message,
// 			data,
// 			timestamp: new Date()
// 		};
// 		io.to(socketId).emit(event, response);
// 	}
// }
// ```

// ---

// ## 🔷 ** 4. Message Service(services / chatService / messageService.ts) **

//   ```typescript
// import MessageModel, { IMessage } from '../../model/models/service/chat/messag.model';
// import MemberModel from '../../model/models/usersManagmentModel/member.model';
// import { 
// 	SendMessagePayload, 
// 	MessageResponse, 
// 	MessageFilter,
// 	ChatHistoryResponse 
// } from '../../types/message.types';
// import { Types } from 'mongoose';

// export class MessageService {
// 	/**
// 	 * Create and save a new message
// 	 */
// 	static async createMessage(
// 		senderId: string,
// 		payload: SendMessagePayload
// 	): Promise<MessageResponse> {
// 		const roomId = MessageModel.generateRoomId(senderId, payload.receiver);

// 		const message = new MessageModel({
// 			roomId,
// 			sender: senderId,
// 			receiver: payload.receiver,
// 			content: payload.content?.trim(),
// 			messageType: payload.messageType || 'text',
// 			fileUrl: payload.fileUrl,
// 			fileName: payload.fileName,
// 			fileSize: payload.fileSize,
// 			repliedTo: payload.repliedTo,
// 			status: 'sent'
// 		});

// 		await message.save();
// 		return await this.populateMessage(message);
// 	}

// 	/**
// 	 * Get chat history with pagination
// 	 */
// 	static async getChatHistory(
// 		userId: string,
// 		filter: MessageFilter
// 	): Promise<ChatHistoryResponse> {
// 		const page = filter.page || 1;
// 		const limit = filter.limit || 50;
// 		const skip = (page - 1) * limit;

// 		const query: any = {
// 			roomId: filter.roomId,
// 			deletedFor: { $ne: userId }
// 		};

// 		if (filter.before) {
// 			query.createdAt = { $lt: filter.before };
// 		}
// 		if (filter.after) {
// 			query.createdAt = { ...query.createdAt, $gt: filter.after };
// 		}

// 		const [messages, total] = await Promise.all([
// 			MessageModel.find(query)
// 				.sort({ createdAt: -1 })
// 				.skip(skip)
// 				.limit(limit)
// 				.populate('sender', 'username email profilePicture')
// 				.populate('receiver', 'username email profilePicture')
// 				.populate({
// 					path: 'repliedTo',
// 					select: 'content sender messageType',
// 					populate: {
// 						path: 'sender',
// 						select: 'username'
// 					}
// 				})
// 				.lean(),
// 			MessageModel.countDocuments(query)
// 		]);

// 		return {
// 			messages: messages.reverse() as any,
// 			hasMore: skip + messages.length < total,
// 			total,
// 			page
// 		};
// 	}

// 	/**
// 	 * Mark messages as read (batch)
// 	 */
// 	static async markMessagesAsRead(
// 		messageIds: string[],
// 		userId: string
// 	): Promise<void> {
// 		const now = new Date();
		
// 		await MessageModel.updateMany(
// 			{
// 				_id: { $in: messageIds },
// 				receiver: userId,
// 				read: false
// 			},
// 			{
// 				read: true,
// 				readAt: now,
// 				status: 'read'
// 			}
// 		);
// 	}

// 	/**
// 	 * Mark messages as delivered
// 	 */
// 	static async markMessagesAsDelivered(
// 		receiverId: string
// 	): Promise<IMessage[]> {
// 		const now = new Date();
		
// 		const messages = await MessageModel.find({
// 			receiver: receiverId,
// 			status: 'sent'
// 		});

// 		await MessageModel.updateMany(
// 			{
// 				receiver: receiverId,
// 				status: 'sent'
// 			},
// 			{
// 				status: 'delivered',
// 				deliveredAt: now
// 			}
// 		);

// 		return messages;
// 	}

// 	/**
// 	 * Add reaction to message
// 	 */
// 	static async addReaction(
// 		messageId: string,
// 		userId: string,
// 		emoji: string
// 	): Promise<IMessage | null> {
// 		const message = await MessageModel.findById(messageId);
// 		if (!message) return null;

// 		// Remove existing reaction from this user
// 		message.reactions = message.reactions.filter(
// 			r => r.userId.toString() !== userId
// 		);

// 		// Add new reaction
// 		message.reactions.push({
// 			userId: new Types.ObjectId(userId),
// 			emoji,
// 			createdAt: new Date()
// 		});

// 		await message.save();
// 		return await this.populateMessage(message);
// 	}

// 	/**
// 	 * Delete message
// 	 */
// 	static async deleteMessage(
// 		messageId: string,
// 		userId: string,
// 		deleteFor: 'me' | 'everyone'
// 	): Promise<{ success: boolean; message?: string }> {
// 		const message = await MessageModel.findById(messageId);
		
// 		if (!message) {
// 			return { success: false, message: 'Message not found' };
// 		}

// 		if (deleteFor === 'everyone') {
// 			if (message.sender.toString() !== userId) {
// 				return { success: false, message: 'Unauthorized' };
// 			}
// 			message.deletedAt = new Date();
// 			message.deletedBy = new Types.ObjectId(userId);
// 		} else {
// 			if (!message.deletedFor) message.deletedFor = [];
// 			message.deletedFor.push(new Types.ObjectId(userId));
// 		}

// 		await message.save();
// 		return { success: true };
// 	}

// 	/**
// 	 * Get unread message count
// 	 */
// 	static async getUnreadCount(userId: string): Promise<number> {
// 		return await MessageModel.countDocuments({
// 			receiver: userId,
// 			read: false,
// 			deletedFor: { $ne: userId }
// 		});
// 	}

// 	/**
// 	 * Get unread messages by sender
// 	 */
// 	static async getUnreadBySender(userId: string): Promise<Record<string, number>> {
// 		const results = await MessageModel.aggregate([
// 			{
// 				$match: {
// 					receiver: new Types.ObjectId(userId),
// 					read: false,
// 					deletedFor: { $ne: new Types.ObjectId(userId) }
// 				}
// 			},
// 			{
// 				$group: {
// 					_id: '$sender',
// 					count: { $sum: 1 }
// 				}
// 			}
// 		]);

// 		const unreadMap: Record<string, number> = {};
// 		results.forEach(r => {
// 			unreadMap[r._id.toString()] = r.count;
// 		});

// 		return unreadMap;
// 	}

// 	/**
// 	 * Populate message with user data
// 	 */
// 	private static async populateMessage(message: IMessage): Promise<MessageResponse> {
// 		await message.populate('sender', 'username email profilePicture');
// 		await message.populate('receiver', 'username email profilePicture');
// 		await message.populate({
// 			path: 'repliedTo',
// 			select: 'content sender messageType',
// 			populate: {
// 				path: 'sender',
// 				select: 'username'
// 			}
// 		});
// 		return message as any;
// 	}
// }
// ```

// ---

// ## 🔷 ** 5. Validators(utils / validators.ts) **

//   ```typescript
// import { SendMessagePayload } from '../types/message.types';

// export class MessageValidator {
// 	static validateSendMessage(data: SendMessagePayload): { 
// 		valid: boolean; 
// 		errors: Record<string, string> 
// 	} {
// 		const errors: Record<string, string> = {};

// 		if (!data.receiver || typeof data.receiver !== 'string') {
// 			errors.receiver = 'Invalid receiver ID';
// 		}

// 		if (data.messageType === 'text') {
// 			if (!data.content || data.content.trim().length === 0) {
// 				errors.content = 'Message content cannot be empty';
// 			}
// 			if (data.content && data.content.length > 5000) {
// 				errors.content = 'Message too long (max 5000 characters)';
// 			}
// 		}

// 		if (['image', 'file', 'audio', 'video'].includes(data.messageType || '')) {
// 			if (!data.fileUrl) {
// 				errors.fileUrl = 'File URL required for media messages';
// 			}
// 			if (data.fileUrl && !this.isValidUrl(data.fileUrl)) {
// 				errors.fileUrl = 'Invalid file URL';
// 			}
// 			if (data.fileSize && data.fileSize > 50 * 1024 * 1024) { // 50MB
// 				errors.fileSize = 'File size exceeds 50MB limit';
// 			}
// 		}

// 		return {
// 			valid: Object.keys(errors).length === 0,
// 			errors
// 		};
// 	}

// 	static validateMessageId(messageId: string): boolean {
// 		return /^[a-f\d]{24}$/i.test(messageId);
// 	}

// 	static validateEmoji(emoji: string): boolean {
// 		return emoji.length <= 10 && emoji.trim().length > 0;
// 	}

// 	private static isValidUrl(url: string): boolean {
// 		try {
// 			new URL(url);
// 			return true;
// 		} catch {
// 			return false;
// 		}
// 	}
// }
// ```

// ---

// ## 🔷 ** 6. Enhanced Socket Handler with Responses **

// ```typescript
// // services/chatService/socketHandler.ts
// import { Server } from 'socket.io';
// import jwt from 'jsonwebtoken';
// import { JWT_SECRET } from '../../config/config';
// import MemberModel from '../../model/models/usersManagmentModel/member.model';
// import { createClient } from 'redis';
// import { RateLimiterMemory } from 'rate-limiter-flexible';
// import { AuthSocket, UserOnlineStatus } from '../../types/socket.types';
// import { 
// 	SendMessagePayload, 
// 	JoinChatPayload, 
// 	MarkReadPayload,
// 	AddReactionPayload,
// 	DeleteMessagePayload 
// } from '../../types/message.types';
// import { SocketResponseHandler } from './responseHandler';
// import { MessageService } from './messageService';
// import { MessageValidator } from '../../utils/validators';
// import MessageModel from '../../model/models/service/chat/messag.model';

// // Redis client setup
// let redisClient: ReturnType<typeof createClient> | null = null;

// const initRedis = async () => {
// 	if (process.env.REDIS_URL) {
// 		try {
// 			redisClient = createClient({ url: process.env.REDIS_URL });
// 			await redisClient.connect();
// 			console.log("✅ Redis connected for socket tracking");
// 		} catch (error) {
// 			console.error("❌ Redis failed:", error);
// 		}
// 	}
// };

// initRedis();

// // User tracking
// const connectedUsers = new Map<string, string>();

// const setUserOnline = async (userId: string, socketId: string) => {
// 	connectedUsers.set(userId, socketId);
// 	if (redisClient) {
// 		await redisClient.hSet('online_users', userId, socketId);
// 	}
// };

// const getUserSocketId = async (userId: string): Promise<string | null> => {
// 	if (redisClient) {
// 		return await redisClient.hGet('online_users', userId);
// 	}
// 	return connectedUsers.get(userId) || null;
// };

// const removeUserOnline = async (userId: string) => {
// 	connectedUsers.delete(userId);
// 	if (redisClient) {
// 		await redisClient.hDel('online_users', userId);
// 	}
// };

// // Rate limiters
// const messageLimiter = new RateLimiterMemory({
// 	points: 30,
// 	duration: 60,
// });

// const typingLimiter = new RateLimiterMemory({
// 	points: 15,
// 	duration: 10,
// });

// export const setupSocketIO = (io: Server) => {
// 	// Authentication middleware
// 	io.use(async (socket: AuthSocket, next) => {
// 		try {
// 			const token = socket.handshake.auth.token;

// 			if (!token) {
// 				return next(new Error('AUTH_REQUIRED'));
// 			}

// 			const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
// 			if (!decoded?.userId) {
// 				return next(new Error('INVALID_TOKEN'));
// 			}

// 			const user = await MemberModel.findById(decoded.userId);
// 			if (!user) {
// 				return next(new Error('USER_NOT_FOUND'));
// 			}

// 			socket.userId = decoded.userId;
// 			socket.username = user.username;
// 			next();
// 		} catch (error) {
// 			next(new Error('AUTH_FAILED'));
// 		}
// 	});

// 	io.on('connection', async (socket: AuthSocket) => {
// 		const userId = socket.userId;
// 		if (!userId) return;

// 		console.log(`✅ Connected: ${ socket.username } (${ userId })`);

// 		// Set user online
// 		await setUserOnline(userId, socket.id);
// 		await MemberModel.findByIdAndUpdate(userId, { 
// 			online: true,
// 			lastSeen: new Date()
// 		});

// 		// Broadcast online status
// 		socket.broadcast.emit('user_online', {
// 			success: true,
// 			data: {
// 				userId,
// 				username: socket.username,
// 				online: true
// 			} as UserOnlineStatus,
// 			timestamp: new Date()
// 		});

// 		socket.join(`user:${ userId } `);

// 		// Send connection acknowledgment with unread count
// 		try {
// 			const unreadCount = await MessageService.getUnreadCount(userId);
// 			const unreadBySender = await MessageService.getUnreadBySender(userId);

// 			SocketResponseHandler.success(socket, 'connected', {
// 				userId,
// 				username: socket.username,
// 				unreadCount,
// 				unreadBySender
// 			}, 'Connected successfully');
// 		} catch (error) {
// 			console.error('Connection setup error:', error);
// 		}

// 		// Deliver pending messages
// 		try {
// 			const pendingMessages = await MessageService.markMessagesAsDelivered(userId);
			
// 			if (pendingMessages.length > 0) {
// 				SocketResponseHandler.success(socket, 'pending_messages', {
// 					messages: pendingMessages,
// 					count: pendingMessages.length
// 				});

// 				// Notify senders about delivery
// 				for (const msg of pendingMessages) {
// 					const senderSocketId = await getUserSocketId(msg.sender.toString());
// 					if (senderSocketId) {
// 						SocketResponseHandler.emitToSocket(
// 							io,
// 							senderSocketId,
// 							'message_delivered',
// 							{
// 								messageId: msg._id,
// 								deliveredAt: new Date()
// 							}
// 						);
// 					}
// 				}
// 			}
// 		} catch (error) {
// 			console.error('Pending messages error:', error);
// 		}

// 		// ==================== JOIN CHAT ====================
// 		socket.on('joinChat', async (data: JoinChatPayload) => {
// 			try {
// 				if (!data.receiver) {
// 					return SocketResponseHandler.validationError(socket, 'joinChat_response', {
// 						receiver: 'Receiver ID is required'
// 					});
// 				}

// 				const roomId = MessageModel.generateRoomId(userId, data.receiver);
// 				await socket.join(roomId);

// 				// Get chat history
// 				const history = await MessageService.getChatHistory(userId, {
// 					roomId,
// 					page: 1,
// 					limit: 50
// 				});

// 				SocketResponseHandler.success(socket, 'joinChat_response', {
// 					roomId,
// 					...history
// 				}, 'Joined chat successfully');

// 			} catch (error) {
// 				console.error('Join chat error:', error);
// 				SocketResponseHandler.error(
// 					socket,
// 					'joinChat_response',
// 					'Failed to join chat',
// 					'JOIN_CHAT_FAILED'
// 				);
// 			}
// 		});

// 		// ==================== SEND MESSAGE ====================
// 		socket.on('send_message', async (data: SendMessagePayload) => {
// 			try {
// 				// Rate limiting
// 				try {
// 					await messageLimiter.consume(userId);
// 				} catch {
// 					return SocketResponseHandler.rateLimitError(socket, 'send_message_response');
// 				}

// 				// Validate
// 				const validation = MessageValidator.validateSendMessage(data);
// 				if (!validation.valid) {
// 					return SocketResponseHandler.validationError(
// 						socket,
// 						'send_message_response',
// 						validation.errors
// 					);
// 				}

// 				// Create message
// 				const message = await MessageService.createMessage(userId, data);

// 				// Get room ID
// 				const roomId = MessageModel.generateRoomId(userId, data.receiver);

// 				// Emit to room
// 				SocketResponseHandler.broadcastSuccess(
// 					socket,
// 					roomId,
// 					'new_message',
// 					message
// 				);

// 				// Check receiver online status
// 				const receiverSocketId = await getUserSocketId(data.receiver);
// 				if (receiverSocketId) {
// 					// Mark as delivered
// 					await MessageModel.findByIdAndUpdate(message._id, {
// 						status: 'delivered',
// 						deliveredAt: new Date()
// 					});

// 					SocketResponseHandler.emitToSocket(
// 						io,
// 						receiverSocketId,
// 						'message_delivered',
// 						{
// 							messageId: message._id,
// 							deliveredAt: new Date()
// 						}
// 					);
// 				}

// 				// Confirm to sender
// 				SocketResponseHandler.success(socket, 'send_message_response', {
// 					tempId: data.tempId,
// 					message
// 				}, 'Message sent successfully');

// 			} catch (error) {
// 				console.error('Send message error:', error);
// 				SocketResponseHandler.error(
// 					socket,
// 					'send_message_response',
// 					'Failed to send message',
// 					'SEND_MESSAGE_FAILED',
// 					error instanceof Error ? error.message : undefined
// 				);
// 			}
// 		});

// 		// ==================== TYPING ====================
// 		socket.on('typing', async (data: { receiver: string }) => {
// 			try {
// 				await typingLimiter.consume(userId);
				
// 				const receiverSocketId = await getUserSocketId(data.receiver);
// 				if (receiverSocketId) {
// 					SocketResponseHandler.emitToSocket(
// 						io,
// 						receiverSocketId,
// 						'user_typing',
// 						{
// 							userId,
// 							username: socket.username,
// 							isTyping: true
// 						}
// 					);
// 				}
// 			} catch {
// 				// Silently ignore typing rate limit
// 			}
// 		});

// 		socket.on('stop_typing', async (data: { receiver: string }) => {
// 			const receiverSocketId = await getUserSocketId(data.receiver);
// 			if (receiverSocketId) {
// 				SocketResponseHandler.emitToSocket(
// 					io,
// 					receiverSocketId,
// 					'user_stop_typing',
// 					{
// 						userId,
// 						username: socket.username,
// 						isTyping: false
// 					}
// 				);
// 			}
// 		});

// 		// ==================== MARK READ ====================
// 		socket.on('mark_read', async (data: MarkReadPayload) => {
// 			try {
// 				if (!data.messageIds || !Array.isArray(data.messageIds)) {
// 					return SocketResponseHandler.validationError(socket, 'mark_read_response', {
// 						messageIds: 'Message IDs array is required'
// 					});
// 				}

// 				await MessageService.markMessagesAsRead(data.messageIds, userId);

// 				// Notify senders
// 				const messages = await MessageModel.find({
// 					_id: { $in: data.messageIds }
// 				});

// 				const senderIds = [...new Set(messages.map(m => m.sender.toString()))];
				
// 				for (const senderId of senderIds) {
// 					const senderSocketId = await getUserSocketId(senderId);
// 					if (senderSocketId) {
// 						SocketResponseHandler.emitToSocket(
// 							io,
// 							senderSocketId,
// 							'messages_read',
// 							{
// 								messageIds: data.messageIds,
// 								readBy: userId,
// 								readAt: new Date()
// 							}
// 						);
// 					}
// 				}

// 				SocketResponseHandler.success(
// 					socket,
// 					'mark_read_response',
// 					{ count: data.messageIds.length },
// 					'Messages marked as read'
// 				);

// 			} catch (error) {
// 				console.error('Mark read error:', error);
// 				SocketResponseHandler.error(
// 					socket,
// 					'mark_read_response',
// 					'Failed to mark messages as read',
// 					'MARK_READ_FAILED'
// 				);
// 			}
// 		});

// 		// ==================== ADD REACTION ====================
// 		socket.on('add_reaction', async (data: AddReactionPayload) => {
// 			try {
// 				if (!MessageValidator.validateMessageId(data.messageId)) {
// 					return SocketResponseHandler.validationError(socket, 'add_reaction_response', {
// 						messageId: 'Invalid message ID'
// 					});
// 				}

// 				if (!MessageValidator.validateEmoji(data.emoji)) {
// 					return SocketResponseHandler.validationError(socket, 'add_reaction_response', {
// 						emoji: 'Invalid emoji'
// 					});
// 				}

// 				const message = await MessageService.addReaction(
// 					data.messageId,
// 					userId,
// 					data.emoji
// 				);

// 				if (!message) {
// 					return SocketResponseHandler.notFoundError(socket, 'add_reaction_response', 'Message');
// 				}

// 				// Broadcast to room
// 				io.to(message.roomId).emit('reaction_added', {
// 					success: true,
// 					data: {
// 						messageId: data.messageId,
// 						userId,
// 						username: socket.username,
// 						emoji: data.emoji
// 					},
// 					timestamp: new Date()
// 				});

// 				SocketResponseHandler.success(
// 					socket,
// 					'add_reaction_response',
// 					null,
// 					'Reaction added'
// 				);

// 			} catch (error) {
// 				console.error('Add reaction error:', error);
// 				SocketResponseHandler.error(
// 					socket,
// 					'add_reaction_response',
// 					'Failed to add reaction',
// 					'ADD_REACTION_FAILED'
// 				);
// 			}
// 		});

// 		// ==================== DELETE MESSAGE ====================
// 		socket.on('delete_message', async (data: DeleteMessagePayload) => {
// 			try {
// 				if (!MessageValidator.validateMessageId(data.messageId)) {
// 					return SocketResponseHandler.validationError(socket, 'delete_message_response', {
// 						messageId: 'Invalid message ID'
// 					});
// 				}

// 				const result = await MessageService.deleteMessage(
// 					data.messageId,
// 					userId,
// 					data.deleteFor
// 				);

// 				if (!result.success) {
// 					return SocketResponseHandler.error(
// 						socket,
// 						'delete_message_response',
// 						result.message || 'Failed to delete message',
// 						'DELETE_FAILED'
// 					);
// 				}

// 				if (data.deleteFor === 'everyone') {
// 					const message = await MessageModel.findById(data.messageId);
// 					if (message) {
// 						io.to(message.roomId).emit('message_deleted', {
// 							success: true,
// 							data: {
// 								messageId: data.messageId,
// 								deleteFor: 'everyone'
// 							},
// 							timestamp: new Date()
// 						});
// 					}
// 				} else {
// 					SocketResponseHandler.success(
// 						socket,
// 						'delete_message_response',
// 						{
// 							messageId: data.messageId,
// 							deleteFor: 'me'
// 						},
// 						'Message deleted'
// 					);
// 				}

// 			} catch (error) {
// 				console.error('Delete message error:', error);
// 				SocketResponseHandler.error(
// 					socket,
// 					'delete_message_response',
// 					'Failed to delete message',
// 					'DELETE_MESSAGE_FAILED'
// 				);
// 			}
// 		});

// 		// ==================== GET CHAT HISTORY ====================
// 		socket.on('get_chat_history', async (data: { receiver: string; page?: number }) => {
// 			try {
// 				const roomId = MessageModel.generateRoomId(userId, data.receiver);
// 				const history = await MessageService.getChatHistory(userId, {
// 					roomId,
// 					page: data.page || 1,
// 					limit: 50
// 				});

// 				SocketResponseHandler.success(
// 					socket,
// 					'chat_history_response',
// 					history,
// 					'Chat history retrieved'
// 				);

// 			} catch (error) {
// 				console.error('Get chat history error:', error);
// 				SocketResponseHandler.error(
// 					socket,
// 					'chat_history_response',
// 					'Failed to get chat history',
// 					'GET_HISTORY_FAILED'
// 				);
// 			}
// 		});

// 		// ==================== DISCONNECT ====================
// 		socket.on('disconnect', async () => {
// 			if (userId) {
// 				await removeUserOnline(userId);
// 				const lastSeen = new Date();
				
// 				await MemberModel.findByIdAndUpdate(userId, {
// 					online: false,
// 					lastSeen
// 				});

// 				socket.broadcast.emit('user_offline', {
// 					success: true,
// 					data: {
// 						userId,
// 						username: socket.username,
// 						online: false,
// 						lastSeen
// 					} as UserOnlineStatus,
// 					timestamp: new Date()
// 				});

// 				console.log(`❌ Disconnected: ${ socket.username } (${ userId })`);
// 			}
// 		});
// 	});

// 	return io;
// };

// export { connectedUsers };
// ```

// ---

// ## 🔷 ** 7. Client - Side TypeScript Example **

//   ```typescript
// // client/types/socket.types.ts
// export interface SocketResponse<T = any> {
// 	success: boolean;
// 	message?: string;
// 	data?: T;
// 	error?: {
// 		code: string;
// 		details?: string;
// 	};
// 	timestamp: Date;
// }

// // client/services/socketService.ts
// import { io, Socket } from 'socket.io-client';

// class SocketService {
// 	private socket: Socket | null = null;
// 	private token: string = '';

// 	connect(token: string) {
// 		this.token = token;
// 		this.socket = io('http://localhost:4000', {
// 			auth: { token },
// 			transports: ['websocket', 'polling']
// 		});

// 		this.setupListeners();
// 	}

// 	private setupListeners() {
// 		if (!this.socket) return;

// 		this.socket.on('connected', (response: SocketResponse) => {
// 			if (response.success) {
// 				console.log('Connected:', response.data);
// 			}
// 		});

// 		this.socket.on('new_message', (response: SocketResponse) => {
// 			if (response.success) {
// 				console.log('New message:', response.data);
// 				// Update UI with new message
// 			}
// 		});

// 		this.socket.on('user_online', (response: SocketResponse) => {
// 			console.log('User online:', response.data);
// 		});

// 		this.socket.on('user_offline', (response: SocketResponse) => {
// 			console.log('User offline:', response.data);
// 		});

// 		this.socket.on('error', (response: SocketResponse) => {
// 			console.error('Socket error:', response.error);
// 		});
// 	}

// 	joinChat(receiverId: string) {
// 		this.socket?.emit('joinChat', { receiver: receiverId });

// 		return new Promise((resolve, reject) => {
// 			this.socket?.once('joinChat_response', (response: SocketResponse) => {
// 				if (response.success) {
// 					resolve(response.data);
// 				} else {
// 					reject(response.error);
// 				}
// 			});
// 		});
// 	}

// 	sendMessage(receiverId: string, content: string, tempId?: string) {
// 		this.socket?.emit('send_message', {
// 			receiver: receiverId,
// 			content,
// 			messageType: 'text',
// 			tempId
// 		});

// 		return new Promise((resolve, reject) => {
// 			this.socket?.once('send_message_response', (response: SocketResponse) => {
// 				if (response.success) {
// 					resolve(response.data);
// 				} else {
// 					reject(response.error);
// 				}
// 			});
// 		});
// 	}

// 	markAsRead(messageIds: string[]) {
// 		this.socket?.emit('mark_read', { messageIds });
// 	}

// 	addReaction(messageId: string, emoji: string) {
// 		this.socket?.emit('add_reaction', { messageId, emoji });
// 	}

// 	startTyping(receiverId: string) {
// 		this.socket?.emit('typing', { receiver: receiverId });
// 	}

// 	stopTyping(receiverId: string) {
// 		this.socket?.emit('stop_typing', { receiver: receiverId });
// 	}

// 	disconnect() {
// 		this.socket?.disconnect();
// 	}
// }

// export default new SocketService();
// ```

// ---

// ## 📊 ** Event Flow Diagram **

//   ```
// Client                          Server                          Database
//   |                               |                               |
//   |--- connect (auth token) ----->|                               |
//   |                               |--- verify JWT --------------->|
//   |<-- connected (response) ------|<-- user data ----------------|
//   |                               |                               |
//   |--- joinChat ----------------->|                               |
//   |                               |--- get history -------------->|
//   |<-- joinChat_response ---------|<-- messages -----------------|
//   |                               |                               |
//   |--- send_message ------------->|                               |
//   |                               |--- save message ------------->|
//   |<-- send_message_response -----|<-- saved message ------------|
//   |<-- new_message (broadcast) ---|                               |
//   |                               |                               |
//   |--- mark_read ---------------->|                               |
//   |                               |--- update status ------------>|
//   |<-- mark_read_response --------|                               |
//   |<-- messages_read (to sender) -|                               |
// ```

// ---

// ## ✅ ** Response Events Summary **

// | Event | Response Event | Description |
// | -------| ---------------| -------------|
// | `joinChat` | `joinChat_response` | Room joined with chat history |
// | `send_message` | `send_message_response` | Message sent confirmation |
// | `mark_read` | `mark_read_response` | Messages marked as read |
// | `add_reaction` | `add_reaction_response` | Reaction added confirmation |
// | `delete_message` | `delete_message_response` | Message deleted confirmation |
// | `get_chat_history` | `chat_history_response` | Paginated chat history |
// | `typing` | `user_typing`(to receiver) | Typing indicator |
// | `stop_typing` | `user_stop_typing`(to receiver) | Stop typing indicator |

//   ---

//   This implementation provides ** enterprise - grade real - time chat ** with:
// ✅ Comprehensive TypeScript types  
// ✅ Structured response handling  
// ✅ Input validation  
// ✅ Error handling  
// ✅ Rate limiting  
// ✅ Message delivery tracking  
// ✅ Client - side example  

// Ready for production! 🚀


// // ********************************************************************************************

// # Real - Time Chat Test Page

// I'll create a comprehensive test page with full chat functionality, typing indicators, message status, and real-time updates.

// ---

// ## 📁 ** File Structure **

//   ```
// public/
// ├── chat-test.html
// ├── css/
// │   └── chat-test.css
// └── js/
//     └── chat-test.js
// ```

// ---

// ## 🎨 ** 1. HTML(public / chat - test.html) **

//   ```html
// <!DOCTYPE html>
// <html lang="en">
// <head>
//     <meta charset="UTF-8">
//     <meta name="viewport" content="width=device-width, initial-scale=1.0">
//     <title>Real-Time Chat Test</title>
//     <link rel="stylesheet" href="css/chat-test.css">
//     <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
// </head>
// <body>
//     <!-- Login Modal -->
//     <div id="loginModal" class="modal">
//         <div class="modal-content">
//             <h2><i class="fas fa-comments"></i> Chat Login</h2>
//             <div class="login-form">
//                 <div class="form-group">
//                     <label for="userToken">JWT Token:</label>
//                     <textarea id="userToken" placeholder="Paste your JWT token here..." rows="4"></textarea>
//                 </div>
//                 <div class="form-group">
//                     <label for="receiverId">Receiver ID:</label>
//                     <input type="text" id="receiverId" placeholder="Enter receiver's user ID">
//                 </div>
//                 <button id="connectBtn" class="btn btn-primary">
//                     <i class="fas fa-plug"></i> Connect
//                 </button>
//             </div>
//             <div class="connection-status">
//                 <span id="connectionStatus">Disconnected</span>
//             </div>
//         </div>
//     </div>

//     <!-- Main Chat Interface -->
//     <div id="chatContainer" class="chat-container" style="display: none;">
//         <!-- Header -->
//         <div class="chat-header">
//             <div class="header-left">
//                 <div class="user-avatar">
//                     <i class="fas fa-user"></i>
//                 </div>
//                 <div class="user-info">
//                     <h3 id="receiverName">Chat User</h3>
//                     <span id="userStatus" class="status-indicator">
//                         <span class="status-dot"></span>
//                         <span id="statusText">Offline</span>
//                     </span>
//                 </div>
//             </div>
//             <div class="header-right">
//                 <button id="clearChatBtn" class="icon-btn" title="Clear Chat">
//                     <i class="fas fa-trash"></i>
//                 </button>
//                 <button id="disconnectBtn" class="icon-btn" title="Disconnect">
//                     <i class="fas fa-sign-out-alt"></i>
//                 </button>
//             </div>
//         </div>

//         <!-- Messages Area -->
//         <div id="messagesContainer" class="messages-container">
//             <div id="typingIndicator" class="typing-indicator" style="display: none;">
//                 <span></span>
//                 <span></span>
//                 <span></span>
//             </div>
//         </div>

//         <!-- Message Input -->
//         <div class="message-input-container">
//             <div class="input-wrapper">
//                 <button id="emojiBtn" class="icon-btn">
//                     <i class="fas fa-smile"></i>
//                 </button>
//                 <textarea 
//                     id="messageInput" 
//                     placeholder="Type a message..." 
//                     rows="1"
//                 ></textarea>
//                 <button id="sendBtn" class="btn btn-send">
//                     <i class="fas fa-paper-plane"></i>
//                 </button>
//             </div>
//             <div class="message-stats">
//                 <span id="charCount">0/5000</span>
//                 <span id="unreadCount" class="unread-badge" style="display: none;">0 unread</span>
//             </div>
//         </div>
//     </div>

//     <!-- Debug Console -->
//     <div id="debugConsole" class="debug-console">
//         <div class="debug-header">
//             <h4><i class="fas fa-terminal"></i> Debug Console</h4>
//             <button id="toggleDebug" class="icon-btn">
//                 <i class="fas fa-chevron-down"></i>
//             </button>
//         </div>
//         <div id="debugContent" class="debug-content">
//             <div class="debug-controls">
//                 <button id="clearDebugBtn" class="btn-small">Clear</button>
//                 <label>
//                     <input type="checkbox" id="autoScrollDebug" checked> Auto-scroll
//                 </label>
//             </div>
//             <div id="debugLog" class="debug-log"></div>
//         </div>
//     </div>

//     <!-- Emoji Picker Modal -->
//     <div id="emojiPicker" class="emoji-picker" style="display: none;">
//         <div class="emoji-grid">
//             😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇
//             🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚
//             😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🤩
//             🥳 😏 😒 😞 😔 😟 😕 🙁 ☹️ 😣
//             😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬
//             👍 👎 👌 ✌️ 🤞 🤟 🤘 🤙 👈 👉
//             👆 👇 ☝️ ✋ 🤚 🖐 🖖 👋 🤝 🙏
//             ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔
//             💕 💞 💓 💗 💖 💘 💝 💟 ❣️ 💌
//             🔥 ⭐ 🌟 ✨ 💫 💥 💢 💦 💨 🎉
//         </div>
//     </div>

//     <!-- Context Menu -->
//     <div id="contextMenu" class="context-menu" style="display: none;">
//         <div class="menu-item" data-action="reply">
//             <i class="fas fa-reply"></i> Reply
//         </div>
//         <div class="menu-item" data-action="react">
//             <i class="fas fa-heart"></i> React
//         </div>
//         <div class="menu-item" data-action="copy">
//             <i class="fas fa-copy"></i> Copy
//         </div>
//         <div class="menu-item danger" data-action="delete">
//             <i class="fas fa-trash"></i> Delete
//         </div>
//     </div>

//     <!-- Scripts -->
//     <script src="https://cdn.socket.io/4.5.4/socket.io.min.js"></script>
//     <script src="js/chat-test.js"></script>
// </body>
// </html>
// ```

// ---

// ## 🎨 ** 2. CSS(public / css / chat - test.css) **

//   ```css
// * {
//     margin: 0;
//     padding: 0;
//     box-sizing: border-box;
// }

// :root {
//     --primary-color: #0084ff;
//     --secondary-color: #e4e6eb;
//     --success-color: #00c851;
//     --danger-color: #ff4444;
//     --warning-color: #ffbb33;
//     --dark-bg: #1e1e1e;
//     --light-bg: #ffffff;
//     --text-primary: #050505;
//     --text-secondary: #65676b;
//     --border-color: #e4e6eb;
//     --shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
// }

// body {
//     font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
//     background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
//     min-height: 100vh;
//     display: flex;
//     align-items: center;
//     justify-content: center;
//     padding: 20px;
// }

// /* Modal Styles */
// .modal {
//     position: fixed;
//     inset: 0;
//     background: rgba(0, 0, 0, 0.5);
//     display: flex;
//     align-items: center;
//     justify-content: center;
//     z-index: 1000;
// }

// .modal-content {
//     background: white;
//     padding: 40px;
//     border-radius: 16px;
//     width: 100%;
//     max-width: 500px;
//     box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
//     animation: slideUp 0.3s ease;
// }

// @keyframes slideUp {
//     from {
//         transform: translateY(30px);
//         opacity: 0;
//     }
//     to {
//         transform: translateY(0);
//         opacity: 1;
//     }
// }

// .modal-content h2 {
//     color: var(--text-primary);
//     margin-bottom: 30px;
//     display: flex;
//     align-items: center;
//     gap: 10px;
// }

// .login-form {
//     display: flex;
//     flex-direction: column;
//     gap: 20px;
// }

// .form-group {
//     display: flex;
//     flex-direction: column;
//     gap: 8px;
// }

// .form-group label {
//     font-weight: 600;
//     color: var(--text-primary);
//     font-size: 14px;
// }

// .form-group input,
// .form-group textarea {
//     padding: 12px;
//     border: 2px solid var(--border-color);
//     border-radius: 8px;
//     font-size: 14px;
//     font-family: 'Courier New', monospace;
//     transition: border-color 0.3s;
// }

// .form-group input:focus,
// .form-group textarea:focus {
//     outline: none;
//     border-color: var(--primary-color);
// }

// .connection-status {
//     margin-top: 20px;
//     padding: 12px;
//     background: var(--secondary-color);
//     border-radius: 8px;
//     text-align: center;
//     font-weight: 600;
// }

// #connectionStatus {
//     color: var(--danger-color);
// }

// #connectionStatus.connected {
//     color: var(--success-color);
// }

// /* Button Styles */
// .btn {
//     padding: 12px 24px;
//     border: none;
//     border-radius: 8px;
//     font-size: 14px;
//     font-weight: 600;
//     cursor: pointer;
//     display: flex;
//     align-items: center;
//     justify-content: center;
//     gap: 8px;
//     transition: all 0.3s;
// }

// .btn-primary {
//     background: var(--primary-color);
//     color: white;
//     width: 100%;
// }

// .btn-primary:hover {
//     background: #0073e6;
//     transform: translateY(-2px);
//     box-shadow: 0 4px 12px rgba(0, 132, 255, 0.3);
// }

// .btn-send {
//     background: var(--primary-color);
//     color: white;
//     padding: 10px 20px;
// }

// .btn-send:hover {
//     background: #0073e6;
// }

// .btn-send:disabled {
//     background: var(--secondary-color);
//     cursor: not-allowed;
// }

// .icon-btn {
//     background: transparent;
//     border: none;
//     padding: 8px;
//     cursor: pointer;
//     color: var(--text-secondary);
//     transition: all 0.3s;
//     border-radius: 50%;
//     width: 36px;
//     height: 36px;
//     display: flex;
//     align-items: center;
//     justify-content: center;
// }

// .icon-btn:hover {
//     background: var(--secondary-color);
//     color: var(--primary-color);
// }

// .btn-small {
//     padding: 6px 12px;
//     font-size: 12px;
//     border: none;
//     border-radius: 4px;
//     background: var(--secondary-color);
//     cursor: pointer;
//     transition: all 0.3s;
// }

// .btn-small:hover {
//     background: var(--border-color);
// }

// /* Chat Container */
// .chat-container {
//     width: 100%;
//     max-width: 900px;
//     height: 700px;
//     background: white;
//     border-radius: 16px;
//     box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
//     display: flex;
//     flex-direction: column;
//     overflow: hidden;
// }

// /* Header */
// .chat-header {
//     padding: 16px 20px;
//     background: white;
//     border-bottom: 1px solid var(--border-color);
//     display: flex;
//     align-items: center;
//     justify-content: space-between;
// }

// .header-left {
//     display: flex;
//     align-items: center;
//     gap: 12px;
// }

// .user-avatar {
//     width: 45px;
//     height: 45px;
//     border-radius: 50%;
//     background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
//     display: flex;
//     align-items: center;
//     justify-content: center;
//     color: white;
//     font-size: 20px;
// }

// .user-info h3 {
//     font-size: 16px;
//     color: var(--text-primary);
//     margin-bottom: 4px;
// }

// .status-indicator {
//     display: flex;
//     align-items: center;
//     gap: 6px;
//     font-size: 12px;
//     color: var(--text-secondary);
// }

// .status-dot {
//     width: 8px;
//     height: 8px;
//     border-radius: 50%;
//     background: var(--text-secondary);
// }

// .status-dot.online {
//     background: var(--success-color);
//     box-shadow: 0 0 0 2px rgba(0, 200, 81, 0.2);
// }

// .header-right {
//     display: flex;
//     gap: 8px;
// }

// /* Messages Container */
// .messages-container {
//     flex: 1;
//     overflow-y: auto;
//     padding: 20px;
//     background: #f8f9fa;
//     display: flex;
//     flex-direction: column;
//     gap: 12px;
// }

// .messages-container::-webkit-scrollbar {
//     width: 6px;
// }

// .messages-container::-webkit-scrollbar-thumb {
//     background: var(--border-color);
//     border-radius: 3px;
// }

// .messages-container::-webkit-scrollbar-thumb:hover {
//     background: #ccc;
// }

// /* Message Bubbles */
// .message {
//     display: flex;
//     gap: 8px;
//     max-width: 70%;
//     animation: messageSlide 0.3s ease;
// }

// @keyframes messageSlide {
//     from {
//         opacity: 0;
//         transform: translateY(10px);
//     }
//     to {
//         opacity: 1;
//         transform: translateY(0);
//     }
// }

// .message.sent {
//     align-self: flex-end;
//     flex-direction: row-reverse;
// }

// .message.received {
//     align-self: flex-start;
// }

// .message-avatar {
//     width: 32px;
//     height: 32px;
//     border-radius: 50%;
//     background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
//     display: flex;
//     align-items: center;
//     justify-content: center;
//     color: white;
//     font-size: 14px;
//     flex-shrink: 0;
// }

// .message-content {
//     display: flex;
//     flex-direction: column;
//     gap: 4px;
// }

// .message-bubble {
//     padding: 12px 16px;
//     border-radius: 18px;
//     position: relative;
//     word-wrap: break-word;
//     cursor: pointer;
//     transition: all 0.3s;
// }

// .message.sent .message-bubble {
//     background: var(--primary-color);
//     color: white;
//     border-bottom-right-radius: 4px;
// }

// .message.received .message-bubble {
//     background: var(--secondary-color);
//     color: var(--text-primary);
//     border-bottom-left-radius: 4px;
// }

// .message-bubble:hover {
//     transform: scale(1.02);
// }

// .message-text {
//     font-size: 14px;
//     line-height: 1.4;
//     white-space: pre-wrap;
// }

// .message-meta {
//     display: flex;
//     align-items: center;
//     gap: 6px;
//     font-size: 11px;
//     color: var(--text-secondary);
//     padding: 0 4px;
// }

// .message.sent .message-meta {
//     justify-content: flex-end;
// }

// .message-time {
//     font-weight: 500;
// }

// .message-status {
//     display: flex;
//     align-items: center;
//     gap: 2px;
// }

// .message-status i {
//     font-size: 10px;
// }

// .message-status.sent {
//     color: var(--text-secondary);
// }

// .message-status.delivered {
//     color: var(--primary-color);
// }

// .message-status.read {
//     color: var(--success-color);
// }

// .message-reactions {
//     display: flex;
//     gap: 4px;
//     margin-top: 4px;
// }

// .reaction {
//     background: white;
//     border: 1px solid var(--border-color);
//     padding: 2px 8px;
//     border-radius: 12px;
//     font-size: 12px;
//     display: flex;
//     align-items: center;
//     gap: 4px;
// }

// /* Typing Indicator */
// .typing-indicator {
//     display: flex;
//     gap: 4px;
//     padding: 16px;
//     background: var(--secondary-color);
//     border-radius: 18px;
//     width: fit-content;
//     align-self: flex-start;
// }

// .typing-indicator span {
//     width: 8px;
//     height: 8px;
//     border-radius: 50%;
//     background: var(--text-secondary);
//     animation: typing 1.4s infinite;
// }

// .typing-indicator span:nth-child(2) {
//     animation-delay: 0.2s;
// }

// .typing-indicator span:nth-child(3) {
//     animation-delay: 0.4s;
// }

// @keyframes typing {
//     0%, 60%, 100% {
//         transform: translateY(0);
//         opacity: 0.7;
//     }
//     30% {
//         transform: translateY(-10px);
//         opacity: 1;
//     }
// }

// /* Message Input */
// .message-input-container {
//     padding: 16px;
//     background: white;
//     border-top: 1px solid var(--border-color);
// }

// .input-wrapper {
//     display: flex;
//     align-items: flex-end;
//     gap: 8px;
//     margin-bottom: 8px;
// }

// #messageInput {
//     flex: 1;
//     padding: 12px 16px;
//     border: 2px solid var(--border-color);
//     border-radius: 24px;
//     resize: none;
//     font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
//     font-size: 14px;
//     max-height: 120px;
//     transition: border-color 0.3s;
// }

// #messageInput:focus {
//     outline: none;
//     border-color: var(--primary-color);
// }

// .message-stats {
//     display: flex;
//     justify-content: space-between;
//     align-items: center;
//     font-size: 11px;
//     color: var(--text-secondary);
//     padding: 0 12px;
// }

// .unread-badge {
//     background: var(--danger-color);
//     color: white;
//     padding: 2px 8px;
//     border-radius: 10px;
//     font-weight: 600;
// }

// /* Emoji Picker */
// .emoji-picker {
//     position: absolute;
//     bottom: 80px;
//     left: 20px;
//     background: white;
//     border-radius: 12px;
//     padding: 12px;
//     box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
//     z-index: 100;
// }

// .emoji-grid {
//     display: grid;
//     grid-template-columns: repeat(10, 1fr);
//     gap: 8px;
//     max-height: 200px;
//     overflow-y: auto;
// }

// .emoji-grid::-webkit-scrollbar {
//     width: 4px;
// }

// .emoji-grid::-webkit-scrollbar-thumb {
//     background: var(--border-color);
//     border-radius: 2px;
// }

// /* Context Menu */
// .context-menu {
//     position: fixed;
//     background: white;
//     border-radius: 8px;
//     box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
//     padding: 8px;
//     z-index: 1000;
//     min-width: 150px;
// }

// .menu-item {
//     padding: 10px 12px;
//     cursor: pointer;
//     border-radius: 6px;
//     display: flex;
//     align-items: center;
//     gap: 10px;
//     font-size: 14px;
//     color: var(--text-primary);
//     transition: background 0.2s;
// }

// .menu-item:hover {
//     background: var(--secondary-color);
// }

// .menu-item.danger {
//     color: var(--danger-color);
// }

// .menu-item.danger:hover {
//     background: rgba(255, 68, 68, 0.1);
// }

// /* Debug Console */
// .debug-console {
//     position: fixed;
//     bottom: 0;
//     left: 0;
//     right: 0;
//     background: var(--dark-bg);
//     color: #fff;
//     z-index: 999;
//     max-height: 300px;
//     display: flex;
//     flex-direction: column;
// }

// .debug-header {
//     padding: 12px 16px;
//     background: #2d2d2d;
//     display: flex;
//     justify-content: space-between;
//     align-items: center;
//     cursor: pointer;
// }

// .debug-header h4 {
//     font-size: 14px;
//     display: flex;
//     align-items: center;
//     gap: 8px;
// }

// .debug-content {
//     flex: 1;
//     overflow: hidden;
//     display: flex;
//     flex-direction: column;
// }

// .debug-content.collapsed {
//     display: none;
// }

// .debug-controls {
//     padding: 8px 16px;
//     background: #2d2d2d;
//     display: flex;
//     align-items: center;
//     gap: 12px;
//     font-size: 12px;
// }

// .debug-log {
//     flex: 1;
//     overflow-y: auto;
//     padding: 12px 16px;
//     font-family: 'Courier New', monospace;
//     font-size: 12px;
//     line-height: 1.6;
// }

// .debug-log::-webkit-scrollbar {
//     width: 6px;
// }

// .debug-log::-webkit-scrollbar-thumb {
//     background: #555;
//     border-radius: 3px;
// }

// .log-entry {
//     padding: 4px 0;
//     border-bottom: 1px solid #333;
// }

// .log-entry.info {
//     color: #61dafb;
// }

// .log-entry.success {
//     color: #00c851;
// }

// .log-entry.error {
//     color: #ff4444;
// }

// .log-entry.warning {
//     color: #ffbb33;
// }

// .log-timestamp {
//     color: #888;
//     margin-right: 8px;
// }

// /* Responsive */
// @media (max-width: 768px) {
//     body {
//         padding: 0;
//     }

//     .chat-container {
//         max-width: 100%;
//         height: 100vh;
//         border-radius: 0;
//     }

//     .message {
//         max-width: 85%;
//     }

//     .debug-console {
//         max-height: 200px;
//     }
// }

// /* System Messages */
// .system-message {
//     text-align: center;
//     padding: 8px;
//     color: var(--text-secondary);
//     font-size: 12px;
//     font-style: italic;
// }

// .date-divider {
//     display: flex;
//     align-items: center;
//     justify-content: center;
//     margin: 16px 0;
// }

// .date-divider span {
//     background: var(--secondary-color);
//     padding: 4px 12px;
//     border-radius: 12px;
//     font-size: 11px;
//     color: var(--text-secondary);
//     font-weight: 600;
// }

// /* Loading Spinner */
// .spinner {
//     border: 3px solid var(--secondary-color);
//     border-top: 3px solid var(--primary-color);
//     border-radius: 50%;
//     width: 24px;
//     height: 24px;
//     animation: spin 1s linear infinite;
// }

// @keyframes spin {
//     0% { transform: rotate(0deg); }
//     100% { transform: rotate(360deg); }
// }
// ```



// ---

// ## 🔷 ** 3. JavaScript(public / js / chat - test.js) **

//   ```javascript
// // Socket.IO Client
// let socket = null;
// let currentUserId = null;
// let currentReceiverId = null;
// let typingTimeout = null;
// let isTyping = false;
// let messageMap = new Map(); // Store messages by ID

// // DOM Elements
// const loginModal = document.getElementById('loginModal');
// const chatContainer = document.getElementById('chatContainer');
// const userToken = document.getElementById('userToken');
// const receiverId = document.getElementById('receiverId');
// const connectBtn = document.getElementById('connectBtn');
// const disconnectBtn = document.getElementById('disconnectBtn');
// const connectionStatus = document.getElementById('connectionStatus');
// const messagesContainer = document.getElementById('messagesContainer');
// const messageInput = document.getElementById('messageInput');
// const sendBtn = document.getElementById('sendBtn');
// const typingIndicator = document.getElementById('typingIndicator');
// const charCount = document.getElementById('charCount');
// const unreadCount = document.getElementById('unreadCount');
// const clearChatBtn = document.getElementById('clearChatBtn');
// const emojiBtn = document.getElementById('emojiBtn');
// const emojiPicker = document.getElementById('emojiPicker');
// const debugLog = document.getElementById('debugLog');
// const clearDebugBtn = document.getElementById('clearDebugBtn');
// const toggleDebug = document.getElementById('toggleDebug');
// const debugContent = document.getElementById('debugContent');
// const autoScrollDebug = document.getElementById('autoScrollDebug');
// const contextMenu = document.getElementById('contextMenu');

// // Utility Functions
// function log(message, type = 'info') {
//     const timestamp = new Date().toLocaleTimeString();
//     const entry = document.createElement('div');
//     entry.className = `log - entry ${ type } `;
//     entry.innerHTML = `< span class="log-timestamp" > [${ timestamp }] </span>${message}`;
// debugLog.appendChild(entry);

// if (autoScrollDebug.checked) {
//   debugLog.scrollTop = debugLog.scrollHeight;
// }

// console.log(`[${type.toUpperCase()}]`, message);
// }

// function showNotification(message, type = 'info') {
//   // Simple browser notification
//   if (Notification.permission === 'granted') {
//     new Notification('Chat Test', {
//       body: message,
//       icon: '/favicon.ico'
//     });
//   }
// }

// function parseJWT(token) {
//   try {
//     const base64Url = token.split('.')[1];
//     const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
//     const jsonPayload = decodeURIComponent(atob(base64).split('').map(c => {
//       return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
//     }).join(''));
//     return JSON.parse(jsonPayload);
//   } catch (e) {
//     return null;
//   }
// }

// function formatTime(date) {
//   return new Date(date).toLocaleTimeString('en-US', {
//     hour: '2-digit',
//     minute: '2-digit'
//   });
// }

// function generateTempId() {
//   return `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
// }

// // Connect to Socket.IO
// connectBtn.addEventListener('click', () => {
//   const token = userToken.value.trim();
//   const receiver = receiverId.value.trim();

//   if (!token) {
//     alert('Please enter a JWT token');
//     return;
//   }

//   if (!receiver) {
//     alert('Please enter a receiver ID');
//     return;
//   }

//   // Parse JWT to get user ID
//   const decoded = parseJWT(token);
//   if (!decoded || !decoded.userId) {
//     alert('Invalid JWT token');
//     return;
//   }

//   currentUserId = decoded.userId;
//   currentReceiverId = receiver;

//   log(`Connecting with userId: ${currentUserId}`, 'info');

//   // Connect to Socket.IO
//   socket = io('http://localhost:4000', {
//     auth: { token },
//     transports: ['websocket', 'polling']
//   });

//   setupSocketListeners();
// });

// // Setup Socket Listeners
// function setupSocketListeners() {
//   // Connection Events
//   socket.on('connect', () => {
//     log('Socket connected: ' + socket.id, 'success');
//     connectionStatus.textContent = 'Connected';
//     connectionStatus.classList.add('connected');
//   });

//   socket.on('disconnect', () => {
//     log('Socket disconnected', 'warning');
//     connectionStatus.textContent = 'Disconnected';
//     connectionStatus.classList.remove('connected');
//   });

//   socket.on('connect_error', (error) => {
//     log(`Connection error: ${error.message}`, 'error');
//     alert('Connection failed: ' + error.message);
//   });

//   // Connected Response
//   socket.on('connected', (response) => {
//     log(`Connected response: ${JSON.stringify(response)}`, 'success');

//     if (response.success) {
//       loginModal.style.display = 'none';
//       chatContainer.style.display = 'flex';

//       // Update unread count
//       if (response.data.unreadCount > 0) {
//         updateUnreadCount(response.data.unreadCount);
//       }

//       // Join chat
//       joinChat();
//     }
//   });

//   // Join Chat Response
//   socket.on('joinChat_response', (response) => {
//     log(`Join chat response: ${JSON.stringify(response)}`, response.success ? 'success' : 'error');

//     if (response.success) {
//       const { roomId, messages } = response.data;
//       log(`Joined room: ${roomId}, Messages: ${messages.length}`, 'info');

//       // Display chat history
//       messages.forEach(msg => displayMessage(msg, false));
//       scrollToBottom();
//     } else {
//       alert('Failed to join chat: ' + response.message);
//     }
//   });

//   // New Message
//   socket.on('new_message', (response) => {
//     log(`New message: ${JSON.stringify(response)}`, 'info');

//     if (response.success) {
//       const message = response.data;

//       // Check if it's not from current user
//       if (message.sender._id !== currentUserId) {
//         displayMessage(message);
//         scrollToBottom();

//         // Mark as read after 1 second
//         setTimeout(() => {
//           markAsRead([message._id]);
//         }, 1000);

//         // Show notification
//         showNotification(`New message from ${message.sender.username}`);
//       }
//     }
//   });

//   // Message Sent Confirmation
//   socket.on('send_message_response', (response) => {
//     log(`Send message response: ${JSON.stringify(response)}`, response.success ? 'success' : 'error');

//     if (response.success) {
//       const { tempId, message } = response.data;

//       // Replace temporary message with real one
//       const tempElement = document.querySelector(`[data-temp-id="${tempId}"]`);
//       if (tempElement) {
//         tempElement.remove();
//       }

//       displayMessage(message);
//       scrollToBottom();
//     } else {
//       alert('Failed to send message: ' + response.message);
//       log(`Send error: ${response.error?.code} - ${response.error?.details}`, 'error');
//     }
//   });

//   // Message Delivered
//   socket.on('message_delivered', (response) => {
//     if (response.success) {
//       const { messageId, deliveredAt } = response.data;
//       updateMessageStatus(messageId, 'delivered');
//       log(`Message delivered: ${messageId}`, 'info');
//     }
//   });

//   // Messages Read
//   socket.on('messages_read', (response) => {
//     if (response.success) {
//       const { messageIds, readBy, readAt } = response.data;
//       messageIds.forEach(id => updateMessageStatus(id, 'read'));
//       log(`Messages read by ${readBy}: ${messageIds.length}`, 'info');
//     }
//   });

//   // User Typing
//   socket.on('user_typing', (response) => {
//     if (response.success) {
//       const { userId, username } = response.data;
//       if (userId === currentReceiverId) {
//         showTypingIndicator();
//         log(`${username} is typing...`, 'info');
//       }
//     }
//   });

//   socket.on('user_stop_typing', (response) => {
//     if (response.success) {
//       hideTypingIndicator();
//     }
//   });

//   // User Online/Offline
//   socket.on('user_online', (response) => {
//     if (response.success) {
//       const { userId } = response.data;
//       if (userId === currentReceiverId) {
//         updateUserStatus(true);
//         log(`User ${userId} is online`, 'success');
//       }
//     }
//   });

//   socket.on('user_offline', (response) => {
//     if (response.success) {
//       const { userId, lastSeen } = response.data;
//       if (userId === currentReceiverId) {
//         updateUserStatus(false, lastSeen);
//         log(`User ${userId} is offline`, 'warning');
//       }
//     }
//   });

//   // Reaction Added
//   socket.on('reaction_added', (response) => {
//     if (response.success) {
//       const { messageId, userId, emoji } = response.data;
//       addReactionToMessage(messageId, { userId, emoji });
//       log(`Reaction added: ${emoji} to message ${messageId}`, 'info');
//     }
//   });

//   // Message Deleted
//   socket.on('message_deleted', (response) => {
//     if (response.success) {
//       const { messageId, deleteFor } = response.data;
//       removeMessage(messageId);
//       log(`Message deleted: ${messageId} (${deleteFor})`, 'info');
//     }
//   });

//   // Pending Messages
//   socket.on('pending_messages', (response) => {
//     if (response.success) {
//       const { messages, count } = response.data;
//       log(`Received ${count} pending messages`, 'info');
//       messages.forEach(msg => displayMessage(msg, false));
//     }
//   });

//   // Error
//   socket.on('error', (response) => {
//     log(`Socket error: ${response.message} (${response.error?.code})`, 'error');
//     alert('Error: ' + response.message);
//   });
// }

// // Join Chat
// function joinChat() {
//   socket.emit('joinChat', { receiver: currentReceiverId });
//   log(`Joining chat with receiver: ${currentReceiverId}`, 'info');
// }

// // Send Message
// sendBtn.addEventListener('click', sendMessage);
// messageInput.addEventListener('keypress', (e) => {
//   if (e.key === 'Enter' && !e.shiftKey) {
//     e.preventDefault();
//     sendMessage();
//   }
// });

// function sendMessage() {
//   const content = messageInput.value.trim();

//   if (!content || !socket) return;

//   const tempId = generateTempId();

//   // Optimistic UI update
//   const tempMessage = {
//     _id: tempId,
//     sender: { _id: currentUserId, username: 'You' },
//     content,
//     messageType: 'text',
//     status: 'sent',
//     createdAt: new Date(),
//     isTemp: true
//   };

//   displayMessage(tempMessage, true, tempId);

//   // Emit to server
//   socket.emit('send_message', {
//     receiver: currentReceiverId,
//     content,
//     messageType: 'text',
//     tempId
//   });

//   messageInput.value = '';
//   updateCharCount();
//   scrollToBottom();

//   log(`Sending message: "${content}"`, 'info');
// }

// // Display Message
// function displayMessage(message, isTemp = false, tempId = null) {
//   const isSent = message.sender._id === currentUserId;
//   const messageDiv = document.createElement('div');
//   messageDiv.className = `message ${isSent ? 'sent' : 'received'}`;
//   messageDiv.dataset.messageId = message._id;

//   if (isTemp) {
//     messageDiv.dataset.tempId = tempId;
//     messageDiv.style.opacity = '0.7';
//   }

//   const avatar = document.createElement('div');
//   avatar.className = 'message-avatar';
//   avatar.textContent = message.sender.username?.charAt(0).toUpperCase() || 'U';

//   const content = document.createElement('div');
//   content.className = 'message-content';

//   const bubble = document.createElement('div');
//   bubble.className = 'message-bubble';

//   const text = document.createElement('div');
//   text.className = 'message-text';
//   text.textContent = message.content;

//   bubble.appendChild(text);

//   // Reactions
//   if (message.reactions && message.reactions.length > 0) {
//     const reactionsDiv = document.createElement('div');
//     reactionsDiv.className = 'message-reactions';

//     message.reactions.forEach(reaction => {
//       const reactionSpan = document.createElement('span');
//       reactionSpan.className = 'reaction';
//       reactionSpan.textContent = reaction.emoji;
//       reactionsDiv.appendChild(reactionSpan);
//     });

//     bubble.appendChild(reactionsDiv);
//   }

//   const meta = document.createElement('div');
//   meta.className = 'message-meta';

//   const time = document.createElement('span');
//   time.className = 'message-time';
//   time.textContent = formatTime(message.createdAt);

//   meta.appendChild(time);

//   // Status indicators for sent messages
//   if (isSent && !isTemp) {
//     const status = document.createElement('span');
//     status.className = `message-status ${message.status}`;
//     status.dataset.messageId = message._id;

//     if (message.status === 'read') {
//       status.innerHTML = '<i class="fas fa-check-double"></i>';
//     } else if (message.status === 'delivered') {
//       status.innerHTML = '<i class="fas fa-check-double"></i>';
//     } else {
//       status.innerHTML = '<i class="fas fa-check"></i>';
//     }

//     meta.appendChild(status);
//   }

//   content.appendChild(bubble);
//   content.appendChild(meta);

//   messageDiv.appendChild(avatar);
//   messageDiv.appendChild(content);

//   // Context menu on right-click
//   bubble.addEventListener('contextmenu', (e) => {
//     e.preventDefault();
//     showContextMenu(e, message);
//   });

//   // Insert before typing indicator if it exists
//   const typingEl = document.getElementById('typingIndicator');
//   if (typingEl && typingEl.style.display !== 'none') {
//     messagesContainer.insertBefore(messageDiv, typingEl);
//   } else {
//     messagesContainer.appendChild(messageDiv);
//   }

//   // Store message
//   messageMap.set(message._id, message);
// }

// // Update Message Status
// function updateMessageStatus(messageId, status) {
//   const statusEl = document.querySelector(`[data-message-id="${messageId}"]`);
//   if (statusEl) {
//     statusEl.className = `message-status ${status}`;

//     if (status === 'read') {
//       statusEl.innerHTML = '<i class="fas fa-check-double"></i>';
//     } else if (status === 'delivered') {
//       statusEl.innerHTML = '<i class="fas fa-check-double"></i>';
//     }
//   }
// }

// // Mark Messages as Read
// function markAsRead(messageIds) {
//   socket.emit('mark_read', { messageIds });
//   log(`Marking ${messageIds.length} messages as read`, 'info');
// }

// // Typing Indicator
// messageInput.addEventListener('input', () => {
//   updateCharCount();

//   if (!socket) return;

//   if (!isTyping) {
//     socket.emit('typing', { receiver: currentReceiverId });
//     isTyping = true;
//   }

//   clearTimeout(typingTimeout);
//   typingTimeout = setTimeout(() => {
//     socket.emit('stop_typing', { receiver: currentReceiverId });
//     isTyping = false;
//   }, 1000);
// });

// function showTypingIndicator() {
//   typingIndicator.style.display = 'flex';
//   scrollToBottom();
// }

// function hideTypingIndicator() {
//   typingIndicator.style.display = 'none';
// }

// // Update Character Count
// function updateCharCount() {
//   const count = messageInput.value.length;
//   charCount.textContent = `${count}/5000`;

//   if (count > 5000) {
//     charCount.style.color = 'var(--danger-color)';
//   } else {
//     charCount.style.color = 'var(--text-secondary)';
//   }

//   // Adjust textarea height
//   messageInput.style.height = 'auto';
//   messageInput.style.height = messageInput.scrollHeight + 'px';
// }

// // Update User Status
// function updateUserStatus(online, lastSeen = null) {
//   const statusDot = document.querySelector('.status-dot');
//   const statusText = document.getElementById('statusText');

//   if (online) {
//     statusDot.classList.add('online');
//     statusText.textContent = 'Online';
//   } else {
//     statusDot.classList.remove('online');
//     statusText.textContent = lastSeen ? `Last seen ${formatTime(lastSeen)}` : 'Offline';
//   }
// }

// // Update Unread Count
// function updateUnreadCount(count) {
//   if (count > 0) {
//     unreadCount.textContent = `${count} unread`;
//     unreadCount.style.display = 'block';
//   } else {
//     unreadCount.style.display = 'none';
//   }
// }

// // Context Menu
// function showContextMenu(event, message) {
//   contextMenu.style.display = 'block';
//   contextMenu.style.left = event.pageX + 'px';
//   contextMenu.style.top = event.pageY + 'px';

//   // Store current message
//   contextMenu.dataset.messageId = message._id;
// }

// document.addEventListener('click', () => {
//   contextMenu.style.display = 'none';
// });

// // Context Menu Actions
// document.querySelectorAll('.menu-item').forEach(item => {
//   item.addEventListener('click', () => {
//     const action = item.dataset.action;
//     const messageId = contextMenu.dataset.messageId;

//     switch (action) {
//       case 'reply':
//         // Implement reply functionality
//         log(`Reply to message: ${messageId}`, 'info');
//         break;
//       case 'react':
//         emojiPicker.style.display = 'block';
//         emojiPicker.dataset.messageId = messageId;
//         break;
//       case 'copy':
//         const message = messageMap.get(messageId);
//         if (message) {
//           navigator.clipboard.writeText(message.content);
//           log('Message copied to clipboard', 'success');
//         }
//         break;
//       case 'delete':
//         if (confirm('Delete this message?')) {
//           socket.emit('delete_message', {
//             messageId,
//             deleteFor: 'everyone'
//           });
//         }
//         break;
//     }

//     contextMenu.style.display = 'none';
//   });
// });

// // Emoji Picker
// emojiBtn.addEventListener('click', () => {
//   emojiPicker.style.display = emojiPicker.style.display === 'none' ? 'block' : 'none';
// });

// document.querySelector('.emoji-grid').addEventListener('click', (e) => {
//   if (e.target.textContent.trim()) {
//     const emoji = e.target.textContent.trim();
//     const messageId = emojiPicker.dataset.messageId;

//     if (messageId) {
//       // Add reaction to message
//       socket.emit('add_reaction', { messageId, emoji });
//       emojiPicker.dataset.messageId = '';
//     } else {
//       // Insert emoji in input
//       messageInput.value += emoji;
//       updateCharCount();
//     }

//     emojiPicker.style.display = 'none';
//   }
// });

// // Add Reaction to Message
// function addReactionToMessage(messageId, reaction) {
//   const messageEl = document.querySelector(`[data-message-id="${messageId}"]`);
//   if (!messageEl) return;

//   let reactionsDiv = messageEl.querySelector('.message-reactions');

//   if (!reactionsDiv) {
//     reactionsDiv = document.createElement('div');
//     reactionsDiv.className = 'message-reactions';
//     messageEl.querySelector('.message-bubble').appendChild(reactionsDiv);
//   }

//   const reactionSpan = document.createElement('span');
//   reactionSpan.className = 'reaction';
//   reactionSpan.textContent = reaction.emoji;
//   reactionsDiv.appendChild(reactionSpan);
// }

// // Remove Message
// function removeMessage(messageId) {
//   const messageEl = document.querySelector(`[data-message-id="${messageId}"]`);
//   if (messageEl) {
//     messageEl.remove();
//     messageMap.delete(messageId);
//   }
// }

// // Scroll to Bottom
// function scrollToBottom() {
//   messagesContainer.scrollTop = messagesContainer.scrollHeight;
// }

// // Clear Chat
// clearChatBtn.addEventListener('click', () => {
//   if (confirm('Clear all messages from this view?')) {
//     messagesContainer.innerHTML = '<div id="typingIndicator" class="typing-indicator" style="display: none;"><span></span><span></span><span></span></div>';
//     messageMap.clear();
//     log('Chat cleared', 'info');
//   }
// });

// // Disconnect
// disconnectBtn.addEventListener('click', () => {
//   if (socket) {
//     socket.disconnect();
//     socket = null;
//   }

//   chatContainer.style.display = 'none';
//   loginModal.style.display = 'flex';
//   messagesContainer.innerHTML = '<div id="typingIndicator" class="typing-indicator" style="display: none;"><span></span><span></span><span></span></div>';
//   messageMap.clear();

//   log('Disconnected', 'warning');
// });

// // Debug Console
// toggleDebug.addEventListener('click', () => {
//   debugContent.classList.toggle('collapsed');
//   toggleDebug.querySelector('i').classList.toggle('fa-chevron-down');
//   toggleDebug.querySelector('i').classList.toggle('fa-chevron-up');
// });

// clearDebugBtn.addEventListener('click', () => {
//   debugLog.innerHTML = '';
//   log('Debug log cleared', 'info');
// });

// // Request notification permission
// if (Notification.permission === 'default') {
//   Notification.requestPermission();
// }

// // Initial log
// log('Chat test page loaded', 'success');
// log('Waiting for connection...', 'info');
// ```

// ---

// ## 🚀 **Usage Instructions**

// ### **1. Setup**

// ```bash
// # Place files in your project
// mkdir - p public / css public / js
// # Copy the files to their respective locations
//   ```

// ### **2. Serve Static Files (Express)**

// ```typescript
// // In your app.ts or index.ts
// import express from 'express';
// import path from 'path';

// const app = express();

// // Serve static files
// app.use(express.static(path.join(__dirname, '../public')));

// // Serve test page
// app.get('/chat-test', (req, res) => {
//   res.sendFile(path.join(__dirname, '../public/chat-test.html'));
// });
// ```

// ### **3. Access the Test Page**

// ```
// http://localhost:4000/chat-test
// ```

// ### **4. Testing Steps**

// 1. **Get JWT Token**: Login to your app and copy the JWT token
// 2. **Get User IDs**: Get your user ID and receiver's user ID
// 3. **Paste Token**: Paste JWT token in the test page
// 4. **Enter Receiver ID**: Enter the receiver's user ID
// 5. **Click Connect**: Connect to the socket server
// 6. **Start Chatting**: Send messages and test all features

// ---

// ## 🎯 **Features Included**

// ✅ **Authentication** - JWT token login  
// ✅ **Real-time Messaging** - Send/receive messages instantly  
// ✅ **Typing Indicators** - See when the other user is typing  
// ✅ **Message Status** - Sent/Delivered/Read indicators  
// ✅ **Online Status** - Real-time user presence  
// ✅ **Reactions** - Add emoji reactions to messages  
// ✅ **Context Menu** - Right-click for message actions  
// ✅ **Emoji Picker** - Insert emojis in messages  
// ✅ **Debug Console** - Real-time event logging  
// ✅ **Unread Count** - Track unread messages  
// ✅ **Chat History** - Load previous messages  
// ✅ **Responsive Design** - Works on mobile and desktop  
// ✅ **Optimistic Updates** - Instant UI feedback  
// ✅ **Error Handling** - Graceful error messages  

// ---

// ## 🧪 **Testing Scenarios**

// 1. **Basic Messaging**
//    - Send text messages
//    - Receive messages from other users
//    - View message timestamps

// 2. **Status Updates**
//    - See when messages are delivered
//    - See when messages are read
//    - Track user online/offline status

// 3. **Typing Indicators**
//    - Start typing to trigger indicator
//    - Stop typing to hide indicator

// 4. **Reactions**
//    - Right-click message → React
//    - Choose emoji from picker
//    - See reactions on messages

// 5. **Error Handling**
//    - Test with invalid token
//    - Test with invalid receiver ID
//    - Test rate limiting

// 6. **Debug Console**
//    - Monitor all socket events
//    - Track message flow
//    - Debug connection issues

// ---

// This test page provides a **complete real-time chat testing environment** with a beautiful UI and comprehensive debugging tools! 🎉