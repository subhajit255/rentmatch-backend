// https://chat.deepseek.com/
// I'll analyze your code and create a complete real-time chat system with rooms and MongoDB storage. Let me break this down into frontend and backend solutions:

// ## Backend Socket Handler with Rooms

// ** `C:\xampp\htdocs\node project\RentMatch\src\services\chatService\socketHandler.ts` **

// ```typescript
// import { Server, Socket } from "socket.io";
// import { Server as HttpServer } from "http";
// import MessageModel from "../../model/models/service/chat/messag.model";
// import mongoose from "mongoose";

// interface MessageData {
//   roomId: string;
//   sender: string;
//   receiver: string;
//   content: string;
//   messageType?: "text" | "image" | "file" | "audio" | "video";
//   fileUrl?: string;
//   repliedTo?: string;
// }

// interface JoinRoomData {
//   roomId: string;
//   userId: string;
// }

// interface TypingData {
//   roomId: string;
//   userId: string;
//   isTyping: boolean;
// }

// interface ReadReceiptData {
//   roomId: string;
//   userId: string;
//   messageId: string;
// }

// export const ChatService = (httpServer: HttpServer) => {
//   const io = new Server(httpServer, {
//     cors: {
//       origin: process.env.FRONTEND_URL || "http://localhost:3000",
//       methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
//       credentials: true
//     }
//   });

//   // Store user's socket IDs for direct messaging
//   const userSockets: Map<string, string[]> = new Map();

//   io.on("connection", (socket: Socket) => {
//     console.log("🔌 New client connected:", socket.id);

//     // Authenticate user and store their socket
//     const userId = socket.handshake.query.userId as string;
//     if (userId) {
//       if (!userSockets.has(userId)) {
//         userSockets.set(userId, []);
//       }
//       userSockets.get(userId)?.push(socket.id);
      
//       // Join user to their personal room for direct messages
//       socket.join(`user:${ userId } `);
//       console.log(`👤 User ${ userId } connected with socket ${ socket.id } `);
//     }

//     // Handle joining chat rooms
//     socket.on("joinRooms", (roomIds: string[]) => {
//       roomIds.forEach(roomId => {
//         socket.join(roomId);
//         console.log(`Socket ${ socket.id } joined room: ${ roomId } `);
//       });
//     });

//     // Handle joining a specific chat room
//     socket.on("joinChat", (data: JoinRoomData) => {
//       const { roomId, userId } = data;
//       socket.join(roomId);
      
//       // Notify others in the room
//       socket.to(roomId).emit("userJoined", {
//         userId,
//         socketId: socket.id,
//         timestamp: new Date()
//       });
      
//       console.log(`User ${ userId } joined room: ${ roomId } `);
//     });

//     // Handle sending messages
//     socket.on("sendMessage", async (messageData: MessageData) => {
//       try {
//         const { roomId, sender, receiver, content, messageType = "text", fileUrl, repliedTo } = messageData;

//         // Validate required fields
//         if (!roomId || !sender || !receiver || !content) {
//           socket.emit("messageError", { error: "Missing required fields" });
//           return;
//         }

//         // Create and save message to database
//         const newMessage = new MessageModel({
//           roomId,
//           sender: new mongoose.Types.ObjectId(sender),
//           receiver: new mongoose.Types.ObjectId(receiver),
//           content,
//           messageType,
//           fileUrl,
//           repliedTo: repliedTo ? new mongoose.Types.ObjectId(repliedTo) : null,
//           read: false,
//           createdAt: new Date()
//         });

//         await newMessage.save();

//         // Populate sender and receiver details
//         const populatedMessage = await MessageModel.findById(newMessage._id)
//           .populate("sender", "name email avatar")
//           .populate("receiver", "name email avatar")
//           .populate("repliedTo");

//         // Emit to everyone in the room including sender
//         io.to(roomId).emit("receiveMessage", populatedMessage);
        
//         // Also emit to receiver's personal room for notifications
//         io.to(`user:${ receiver } `).emit("newMessageNotification", {
//           roomId,
//           message: populatedMessage
//         });

//         console.log(`📨 Message sent in room ${ roomId }: ${ content.substring(0, 50) }...`);
//       } catch (error) {
//         console.error("Error saving message:", error);
//         socket.emit("messageError", { error: "Failed to send message" });
//       }
//     });

//     // Handle typing indicators
//     socket.on("typing", (data: TypingData) => {
//       const { roomId, userId, isTyping } = data;
//       socket.to(roomId).emit("userTyping", { userId, isTyping });
//     });

//     // Handle message read receipts
//     socket.on("markAsRead", async (data: ReadReceiptData) => {
//       try {
//         const { roomId, userId, messageId } = data;
        
//         // Update message as read
//         await MessageModel.findByIdAndUpdate(messageId, {
//           read: true,
//           readAt: new Date()
//         });

//         // Notify others in the room
//         io.to(roomId).emit("messageRead", {
//           messageId,
//           userId,
//           roomId,
//           readAt: new Date()
//         });
//       } catch (error) {
//         console.error("Error marking message as read:", error);
//       }
//     });

//     // Handle fetching chat history
//     socket.on("getChatHistory", async (data: { roomId: string; page?: number; limit?: number }) => {
//       try {
//         const { roomId, page = 1, limit = 50 } = data;
//         const skip = (page - 1) * limit;

//         const messages = await MessageModel.find({ roomId, deletedAt: null })
//           .sort({ createdAt: -1 })
//           .skip(skip)
//           .limit(limit)
//           .populate("sender", "name email avatar")
//           .populate("receiver", "name email avatar")
//           .populate("repliedTo")
//           .populate("reactions.userId", "name email avatar");

//         const total = await MessageModel.countDocuments({ roomId, deletedAt: null });

//         socket.emit("chatHistory", {
//           roomId,
//           messages: messages.reverse(), // Return in chronological order
//           pagination: {
//             page,
//             limit,
//             total,
//             pages: Math.ceil(total / limit)
//           }
//         });
//       } catch (error) {
//         console.error("Error fetching chat history:", error);
//         socket.emit("messageError", { error: "Failed to fetch chat history" });
//       }
//     });

//     // Handle message reactions
//     socket.on("addReaction", async (data: { messageId: string; userId: string; emoji: string; roomId: string }) => {
//       try {
//         const { messageId, userId, emoji, roomId } = data;

//         const message = await MessageModel.findById(messageId);
//         if (!message) return;

//         // Check if user already reacted with this emoji
//         const existingReaction = message.reactions.find(
//           r => r.userId.toString() === userId && r.emoji === emoji
//         );

//         if (existingReaction) {
//           // Remove reaction if exists
//           message.reactions = message.reactions.filter(
//             r => !(r.userId.toString() === userId && r.emoji === emoji)
//           );
//         } else {
//           // Add new reaction
//           message.reactions.push({
//             userId: new mongoose.Types.ObjectId(userId),
//             emoji,
//             createdAt: new Date()
//           });
//         }

//         await message.save();

//         // Broadcast updated reactions to room
//         io.to(roomId).emit("messageReactionUpdated", {
//           messageId,
//           reactions: message.reactions
//         });
//       } catch (error) {
//         console.error("Error adding reaction:", error);
//       }
//     });

//     // Handle message deletion
//     socket.on("deleteMessage", async (data: { messageId: string; userId: string; roomId: string }) => {
//       try {
//         const { messageId, userId, roomId } = data;

//         await MessageModel.findByIdAndUpdate(messageId, {
//           deletedAt: new Date(),
//           deletedBy: new mongoose.Types.ObjectId(userId)
//         });

//         io.to(roomId).emit("messageDeleted", {
//           messageId,
//           userId,
//           roomId,
//           deletedAt: new Date()
//         });
//       } catch (error) {
//         console.error("Error deleting message:", error);
//       }
//     });

//     // Handle disconnection
//     socket.on("disconnect", () => {
//       console.log("🔌 Client disconnected:", socket.id);
      
//       // Remove socket from userSockets
//       if (userId) {
//         const userSocketIds = userSockets.get(userId) || [];
//         const updatedSockets = userSocketIds.filter(id => id !== socket.id);
        
//         if (updatedSockets.length > 0) {
//           userSockets.set(userId, updatedSockets);
//         } else {
//           userSockets.delete(userId);
//         }
//       }
//     });
//   });

//   return io;
// };
// ```

// ## Updated Backend Index

// 	** `C:\xampp\htdocs\node project\RentMatch\src\index.ts` **

// 	```typescript
// import http from "http";
// import * as dotenv from "dotenv";
// dotenv.config({ path: __dirname + "/.env" });
// import connectDb from "./config/db";
// import app from "./app";
// import { NODE_ENV, PORT as CONFIG_PORT } from "./config/config";
// import { ChatService } from "./services/chatService/socketHandler";

// connectDb();

// const httpServer = http.createServer(app);

// // Initialize chat service
// const io = ChatService(httpServer);

// const PORT = CONFIG_PORT || (NODE_ENV === "PROD" ? 4000 : NODE_ENV === "DEV" ? 5015 : 4000);

// const server = httpServer.listen(PORT, () => {
//   console.log("info", `\x1b[33m \x1b[1m Server is running in ${ NODE_ENV } mode on port ${ PORT } \x1b[0m`);
// });

// // Graceful shutdown
// process.on("SIGTERM", () => {
//   console.log("SIGTERM received, closing HTTP server...");
//   server.close(() => {
//     console.log("HTTP server closed");
//     process.exit(0);
//   });
// });
// ```

// ## Frontend Socket Hook with Rooms

// ** `C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\utils\socket.ts` **

// ```typescript
// import io, { Socket } from "socket.io-client";
// import { DefaultEventsMap } from "@socket.io/component-emitter";

// // Types
// export interface Message {
//   _id: string;
//   roomId: string;
//   sender: {
//     _id: string;
//     name: string;
//     email: string;
//     avatar?: string;
//   };
//   receiver: {
//     _id: string;
//     name: string;
//     email: string;
//     avatar?: string;
//   };
//   content: string;
//   messageType: "text" | "image" | "file" | "audio" | "video";
//   fileUrl?: string;
//   read: boolean;
//   readAt?: Date;
//   createdAt: Date;
//   reactions: Array<{
//     userId: string;
//     emoji: string;
//     createdAt: Date;
//   }>;
//   repliedTo?: Message;
//   deletedAt?: Date;
//   deletedBy?: string;
// }

// export interface ChatHistoryResponse {
//   roomId: string;
//   messages: Message[];
//   pagination: {
//     page: number;
//     limit: number;
//     total: number;
//     pages: number;
//   };
// }

// class SocketService {
//   private socket: Socket | null = null;
//   private messageListeners: Map<string, ((message: Message) => void)[]> = new Map();
//   private typingListeners: Map<string, ((data: { userId: string; isTyping: boolean }) => void)[]> = new Map();
//   private connectionListeners: Array<(connected: boolean) => void> = [];

//   // Initialize socket connection
//   connect(userId: string): Socket | null {
//     const socketUrl = process.env.REACT_APP_SOCKET_URL;
    
//     if (!socketUrl) {
//       console.error("REACT_APP_SOCKET_URL is not defined");
//       return null;
//     }

//     this.socket = io(socketUrl, {
//       transports: ["websocket"],
//       reconnection: true,
//       reconnectionAttempts: 5,
//       reconnectionDelay: 1000,
//       timeout: 10000,
//       autoConnect: true,
//       query: { userId } // Send userId for authentication
//     });

//     this.setupEventListeners();
//     return this.socket;
//   }

//   // Setup default event listeners
//   private setupEventListeners(): void {
//     if (!this.socket) return;

//     this.socket.on("connect", () => {
//       console.log("Socket connected:", this.socket?.id);
//       this.notifyConnectionListeners(true);
//     });

//     this.socket.on("disconnect", (reason) => {
//       console.log("Socket disconnected:", reason);
//       this.notifyConnectionListeners(false);
//     });

//     this.socket.on("connect_error", (error) => {
//       console.error("Socket connection error:", error);
//     });

//     // Handle incoming messages
//     this.socket.on("receiveMessage", (message: Message) => {
//       const listeners = this.messageListeners.get(message.roomId) || [];
//       listeners.forEach(listener => listener(message));
//     });

//     // Handle typing indicators
//     this.socket.on("userTyping", (data: { userId: string; isTyping: boolean; roomId: string }) => {
//       const listeners = this.typingListeners.get(data.roomId) || [];
//       listeners.forEach(listener => listener({ userId: data.userId, isTyping: data.isTyping }));
//     });

//     // Handle message read receipts
//     this.socket.on("messageRead", (data: { messageId: string; userId: string; roomId: string; readAt: Date }) => {
//       // Update message read status in UI
//       console.log("Message read:", data);
//     });

//     // Handle message reactions
//     this.socket.on("messageReactionUpdated", (data: { messageId: string; reactions: any[] }) => {
//       console.log("Reactions updated:", data);
//     });

//     // Handle message deletion
//     this.socket.on("messageDeleted", (data: { messageId: string; roomId: string }) => {
//       console.log("Message deleted:", data);
//     });
//   }

//   // Join multiple chat rooms
//   joinRooms(roomIds: string[]): void {
//     if (this.socket?.connected) {
//       this.socket.emit("joinRooms", roomIds);
//     }
//   }

//   // Join a specific chat room
//   joinChat(roomId: string, userId: string): void {
//     if (this.socket?.connected) {
//       this.socket.emit("joinChat", { roomId, userId });
//     }
//   }

//   // Send a message
//   async sendMessage(messageData: {
//     roomId: string;
//     sender: string;
//     receiver: string;
//     content: string;
//     messageType?: string;
//     fileUrl?: string;
//     repliedTo?: string;
//   }): Promise<boolean> {
//     if (!this.socket?.connected) {
//       console.error("Socket not connected");
//       return false;
//     }

//     this.socket.emit("sendMessage", messageData);
//     return true;
//   }

//   // Send typing indicator
//   sendTyping(roomId: string, userId: string, isTyping: boolean): void {
//     if (this.socket?.connected) {
//       this.socket.emit("typing", { roomId, userId, isTyping });
//     }
//   }

//   // Mark message as read
//   markAsRead(roomId: string, userId: string, messageId: string): void {
//     if (this.socket?.connected) {
//       this.socket.emit("markAsRead", { roomId, userId, messageId });
//     }
//   }

//   // Get chat history
//   getChatHistory(roomId: string, page: number = 1, limit: number = 50): Promise<ChatHistoryResponse> {
//     return new Promise((resolve, reject) => {
//       if (!this.socket?.connected) {
//         reject(new Error("Socket not connected"));
//         return;
//       }

//       this.socket.emit("getChatHistory", { roomId, page, limit });
      
//       // Listen for response
//       this.socket.once("chatHistory", (data: ChatHistoryResponse) => {
//         resolve(data);
//       });

//       // Set timeout
//       setTimeout(() => reject(new Error("Timeout")), 5000);
//     });
//   }

//   // Add reaction to message
//   addReaction(messageId: string, userId: string, emoji: string, roomId: string): void {
//     if (this.socket?.connected) {
//       this.socket.emit("addReaction", { messageId, userId, emoji, roomId });
//     }
//   }

//   // Delete message
//   deleteMessage(messageId: string, userId: string, roomId: string): void {
//     if (this.socket?.connected) {
//       this.socket.emit("deleteMessage", { messageId, userId, roomId });
//     }
//   }

//   // Subscribe to messages in a room
//   onMessage(roomId: string, callback: (message: Message) => void): () => void {
//     if (!this.messageListeners.has(roomId)) {
//       this.messageListeners.set(roomId, []);
//     }
//     this.messageListeners.get(roomId)!.push(callback);

//     // Return unsubscribe function
//     return () => {
//       const listeners = this.messageListeners.get(roomId) || [];
//       const index = listeners.indexOf(callback);
//       if (index > -1) {
//         listeners.splice(index, 1);
//       }
//     };
//   }

//   // Subscribe to typing indicators in a room
//   onTyping(roomId: string, callback: (data: { userId: string; isTyping: boolean }) => void): () => void {
//     if (!this.typingListeners.has(roomId)) {
//       this.typingListeners.set(roomId, []);
//     }
//     this.typingListeners.get(roomId)!.push(callback);

//     return () => {
//       const listeners = this.typingListeners.get(roomId) || [];
//       const index = listeners.indexOf(callback);
//       if (index > -1) {
//         listeners.splice(index, 1);
//       }
//     };
//   }

//   // Subscribe to connection status
//   onConnectionChange(callback: (connected: boolean) => void): () => void {
//     this.connectionListeners.push(callback);
//     return () => {
//       const index = this.connectionListeners.indexOf(callback);
//       if (index > -1) {
//         this.connectionListeners.splice(index, 1);
//       }
//     };
//   }

//   private notifyConnectionListeners(connected: boolean): void {
//     this.connectionListeners.forEach(listener => listener(connected));
//   }

//   // Check if socket is connected
//   isConnected(): boolean {
//     return this.socket?.connected || false;
//   }

//   // Disconnect socket
//   disconnect(): void {
//     if (this.socket) {
//       this.socket.disconnect();
//       this.socket = null;
//     }
//   }

//   // Get socket ID
//   getSocketId(): string | null {
//     return this.socket?.id || null;
//   }
// }

// // Create singleton instance
// export const socketService = new SocketService();
// export default socketService;
// ```

// ## Updated ChatWindow Component

// 	** `C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\components\chats\chatWindow.tsx` **

// 	```typescript
// import React, { useState, useEffect, useRef } from "react";
// import Icon from "../icons/icon";
// import { socketService, Message } from "../../utils/socket";
// import { useAuth } from "../../hooks/useAuth"; // Assuming you have an auth hook

// interface ChatWindowProps {
//   selectedForChat: any;
//   currentUser: any; // Add current user prop
// }

// const ChatWindow: React.FC<ChatWindowProps> = ({ selectedForChat, currentUser }) => {
//   const [messages, setMessages] = useState<Message[]>([]);
//   const [newMessage, setNewMessage] = useState("");
//   const [isTyping, setIsTyping] = useState(false);
//   const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
//   const [page, setPage] = useState(1);
//   const [hasMore, setHasMore] = useState(true);
//   const [loading, setLoading] = useState(false);
  
//   const messagesEndRef = useRef<HTMLDivElement>(null);
//   const typingTimeoutRef = useRef<NodeJS.Timeout>();
//   const messagesContainerRef = useRef<HTMLDivElement>(null);
//   const initialLoadRef = useRef(true);

//   const roomId = selectedForChat 
//     ? [currentUser?.id, selectedForChat.id].sort().join("-") 
//     : null;

//   // Load chat history when room changes
//   useEffect(() => {
//     if (roomId && currentUser) {
//       loadChatHistory();
      
//       // Join the chat room
//       socketService.joinChat(roomId, currentUser.id);
      
//       // Subscribe to new messages
//       const unsubscribe = socketService.onMessage(roomId, (message) => {
//         setMessages(prev => [...prev, message]);
//         scrollToBottom();
        
//         // Mark message as read if it's from someone else
//         if (message.sender._id !== currentUser.id) {
//           socketService.markAsRead(roomId, currentUser.id, message._id);
//         }
//       });

//       // Subscribe to typing indicators
//       const unsubscribeTyping = socketService.onTyping(roomId, (data) => {
//         setTypingUsers(prev => {
//           const newSet = new Set(prev);
//           if (data.isTyping) {
//             newSet.add(data.userId);
//           } else {
//             newSet.delete(data.userId);
//           }
//           return newSet;
//         });
//       });

//       return () => {
//         unsubscribe();
//         unsubscribeTyping();
//       };
//     }
//   }, [roomId, currentUser]);

//   const loadChatHistory = async (reset: boolean = false) => {
//     if (!roomId || loading) return;
    
//     setLoading(true);
//     try {
//       const response = await socketService.getChatHistory(roomId, reset ? 1 : page, 50);
      
//       if (reset) {
//         setMessages(response.messages);
//         setPage(2);
//       } else {
//         setMessages(prev => [...response.messages, ...prev]);
//         setPage(prev => prev + 1);
//       }
      
//       setHasMore(response.pagination.page < response.pagination.pages);
      
//       // Scroll to bottom on initial load
//       if (reset && initialLoadRef.current) {
//         setTimeout(scrollToBottom, 100);
//         initialLoadRef.current = false;
//       }
//     } catch (error) {
//       console.error("Failed to load chat history:", error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   // Handle scroll for pagination
//   const handleScroll = () => {
//     if (!messagesContainerRef.current || loading || !hasMore) return;
    
//     const { scrollTop } = messagesContainerRef.current;
//     if (scrollTop === 0) {
//       loadChatHistory();
//     }
//   };

//   const scrollToBottom = () => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   };

//   const handleSendMessage = (e: React.FormEvent) => {
//     e.preventDefault();
    
//     if (!newMessage.trim() || !roomId || !currentUser || !selectedForChat) return;

//     socketService.sendMessage({
//       roomId,
//       sender: currentUser.id,
//       receiver: selectedForChat.id,
//       content: newMessage.trim(),
//       messageType: "text"
//     });

//     setNewMessage("");
//     scrollToBottom();
//   };

//   const handleTyping = (e: React.ChangeEvent<HTMLInputElement>) => {
//     setNewMessage(e.target.value);
    
//     if (!roomId || !currentUser) return;

//     // Send typing indicator
//     socketService.sendTyping(roomId, currentUser.id, true);

//     // Clear previous timeout
//     if (typingTimeoutRef.current) {
//       clearTimeout(typingTimeoutRef.current);
//     }

//     // Set timeout to stop typing indicator
//     typingTimeoutRef.current = setTimeout(() => {
//       socketService.sendTyping(roomId, currentUser.id, false);
//     }, 1000);
//   };

//   const formatMessageTime = (date: Date) => {
//     return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
//   };

//   if (!selectedForChat) {
//     return (
//       <div className="flex-1 flex items-center justify-center bg-white rounded-md">
//         <p className="text-gray-500">Select a contact to start chatting</p>
//       </div>
//     );
//   }

//   const typingUserNames = Array.from(typingUsers)
//     .filter(id => id !== currentUser?.id)
//     .map(id => id === selectedForChat.id ? selectedForChat.name : "Someone")
//     .join(", ");

//   return (
//     <div className="flex-1 flex flex-col bg-white rounded-md">
//       {/* Header */}
//       <div className="px-6 py-4 border-b flex items-center justify-between bg-secondary/20 rounded-t-md">
//         <div className="flex items-center gap-3">
//           <img
//             src={selectedForChat?.avatar || "https://i.pravatar.cc/40?img=1"}
//             className="w-10 h-10 rounded-full"
//             alt={selectedForChat?.name}
//           />
//           <div>
//             <h3 className="font-semibold text-sm">{selectedForChat?.name}</h3>
//             <p className="text-xs text-gray-500">
//               {typingUsers.size > 0 
//                 ? `${ typingUserNames } typing...` 
//                 : socketService.isConnected() ? "Online" : "Connecting..."}
//             </p>
//           </div>
//         </div>
//         <button className="text-gray-400">⋮</button>
//       </div>

//       {/* Messages */}
//       <div 
//         ref={messagesContainerRef}
//         className="flex-1 p-6 space-y-4 overflow-y-auto"
//         onScroll={handleScroll}
//       >
//         {loading && (
//           <div className="text-center text-gray-500">Loading...</div>
//         )}
        
//         {messages.map((msg, index) => (
//           <div
//             key={msg._id || index}
//             className={`flex ${
// 	msg.sender._id === currentUser?.id ? "justify-end" : "justify-start"
// } `}
//           >
//             <div
//               className={`max - w - [60 %] px - 4 py - 2 rounded - lg text - sm ${
// 	msg.sender._id === currentUser?.id
// 		? "bg-chat-right text-gray-900"
// 		: "bg-chat-left text-gray-900"
// } `}
//             >
//               {msg.repliedTo && (
//                 <div className="text-xs text-gray-500 border-l-2 border-gray-300 pl-2 mb-1">
//                   Replying to: {msg.repliedTo.content.substring(0, 30)}...
//                 </div>
//               )}
//               <p>{msg.content}</p>
//               <div className="flex items-center justify-end gap-1 mt-1">
//                 <span className="text-xs text-gray-400">
//                   {formatMessageTime(msg.createdAt)}
//                 </span>
//                 {msg.sender._id === currentUser?.id && (
//                   <span className="text-xs text-gray-400">
//                     {msg.read ? "✓✓" : "✓"}
//                   </span>
//                 )}
//               </div>
//               {msg.reactions.length > 0 && (
//                 <div className="flex gap-1 mt-1">
//                   {msg.reactions.map((reaction, i) => (
//                     <span key={i} className="text-xs bg-gray-200 rounded-full px-2 py-1">
//                       {reaction.emoji}
//                     </span>
//                   ))}
//                 </div>
//               )}
//             </div>
//           </div>
//         ))}
//         <div ref={messagesEndRef} />
//       </div>

//       {/* Input */}
//       <form onSubmit={handleSendMessage} className="mx-4 flex items-center">
//         <input
//           value={newMessage}
//           onChange={handleTyping}
//           placeholder="Type your text..."
//           className="w-full h-15 pl-4 pr-8 py-2 rounded-l-md border border-chat-input-border bg-chat-input/20 focus:outline-none mb-4"
//         />
//         <button 
//           type="submit"
//           className="bg-primary text-white px-4 py-2 rounded-r-md hover:bg-primary/50 mb-4 h-15 disabled:opacity-50"
//           disabled={!newMessage.trim()}
//         >
//           <Icon name="Send" className="w-5 h-5 inline-block ml-1" />
//         </button>
//       </form>
//     </div>
//   );
// };

// export default ChatWindow;
// ```

// ## Updated MessagePage Component

// 	** `C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\components\chats\messagePage.tsx` **

// 	```typescript
// import React, { useEffect, useState } from "react";
// import ContactList from "./contactList";
// import ChatWindow from "./chatWindow";
// import { socketService } from "../../utils/socket";
// import { useAuth } from "../../hooks/useAuth"; // Assuming you have an auth hook

// // Mock data - replace with actual API calls
// const chatContacts = [
//   {
//     id: "1",
//     name: "Steve Smith",
//     lastMessage: "I am fine. How can I help you?",
//     lastMessageTime: "10:30 am",
//     avatar: "https://i.pravatar.cc/40?img=1",
//     unreadCount: 1,
//     active: false,
//   },
//   {
//     id: "2",
//     name: "Indranil Sen",
//     lastMessage: "Start learning from scratch",
//     lastMessageTime: "09:45 am",
//     avatar: "https://i.pravatar.cc/40?img=2",
//     unreadCount: 1,
//     active: true,
//   },
//   {
//     id: "3",
//     name: "Anonymous",
//     lastMessage: "Yes, you can do it easily",
//     lastMessageTime: "",
//     avatar: "",
//     unreadCount: 0,
//     active: false,
//   }
// ];

// const MessagePage: React.FC = () => {
//   const [selectedForChat, setSelectedForChat] = useState<any>(null);
//   const [isConnected, setIsConnected] = useState(false);
//   const { user } = useAuth(); // Get current user from auth hook

//   useEffect(() => {
//     if (user?.id) {
//       // Connect to socket
//       const socket = socketService.connect(user.id);
      
//       // Subscribe to connection status
//       const unsubscribe = socketService.onConnectionChange((connected) => {
//         setIsConnected(connected);
//       });

//       // Join all chat rooms
//       const roomIds = chatContacts.map(contact => 
//         [user.id, contact.id].sort().join("-")
//       );
//       socketService.joinRooms(roomIds);

//       return () => {
//         unsubscribe();
//         socketService.disconnect();
//       };
//     }
//   }, [user]);

//   return (
//     <div className="flex gap-4 h-[calc(100vh-154px)]">
//       <ContactList
//         selectedForChat={selectedForChat}
//         setSelectedForChat={setSelectedForChat}
//         contacts={chatContacts}
//       />
//       {selectedForChat && (
//         <ChatWindow 
//           selectedForChat={selectedForChat} 
//           currentUser={user}
//         />
//       )}
//     </div>
//   );
// };

// export default MessagePage;
// ```

// ## Key Features Implemented:

// 1. ** Room - based Architecture **: Each chat between two users has a unique room ID
// 2. ** Message Storage **: Messages are saved to MongoDB with proper schema
// 3. ** Real - time Features **:
// - Instant message delivery
// 	- Typing indicators
// 		- Read receipts
// 			- Message reactions
// 				- Message deletion
// 					- Reply to messages

// 4. ** Pagination **: Chat history loads in pages for performance
// 5. ** Connection Management **: Proper socket connection handling
// 6. ** Type Safety **: Full TypeScript support
// 7. ** Error Handling **: Comprehensive error handling
// 8. ** Scalability **: Room - based architecture allows for group chats later

// ## Environment Variables Needed:

// **.env ** (Backend):
// ```env
// FRONTEND_URL=http://localhost:3000
// MONGODB_URI=your_mongodb_uri
// ```

// 	**.env ** (Frontend):
// ```env
// REACT_APP_SOCKET_URL=http://localhost:4000
// ```

// This solution provides a complete, scalable real - time chat system with rooms and MongoDB storage.The architecture allows for easy extension to group chats, file sharing, and other features.