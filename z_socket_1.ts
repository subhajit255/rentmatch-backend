// https://www.genspark.ai/
// # Analysis & Real - time Chat Implementation Guide

// ## Current Issues & Improvements Needed

// ### 🔴 ** Critical Issues **

// 	1. ** Socket Connection Mismatch **
// 		- Backend listens on port ** 4000 ** (index.ts)
// 			- Frontend CORS allows`http://localhost:4000`(chatService.ts)
// 				- But frontend likely connects to ** port 5015 ** (DEV mode)
//    - ** Socket URL not defined ** - `REACT_APP_SOCKET_URL` missing in .env

// 2. ** No Room Logic Implementation **
// 	- Socket events exist but room joining / leaving not implemented
// 		- `joinChat` handler is empty
// 			- No room - based message broadcasting

// 3. ** Message Flow Issues **
// 	- `sendMessage` only emits back to sender, not to receiver
// 		- No validation for required fields(sender, receiver, content)
// 			- Missing error handling

// 4. ** State Management **
// 	- Messages are hardcoded in `ChatWindow`
// 		- No real - time message fetching from backend
// 			- No socket integration in React components

// ---

// ## 🛠️ ** Fixed Implementation **

// ### ** 1. Backend: Complete Socket Handler **

// 	```typescript
// // C:\xampp\htdocs\node project\RentMatch\src\services\chatService\chatService.ts
// import { Server, Socket } from "socket.io";
// import MessageModel from "../../model/models/service/chat/messag.model";
// import mongoose from "mongoose";

// interface ISocketUser {
//   userId: string;
//   socketId: string;
// }

// interface ISendMessagePayload {
//   roomId: string;
//   sender: string;
//   receiver: string;
//   content: string;
//   messageType?: "text" | "image" | "file" | "audio" | "video";
//   fileUrl?: string;
//   repliedTo?: string;
// }

// export const ChatService = (httpServer: any) => {
//   const io = new Server(httpServer, {
//     cors: {
//       origin: ["http://localhost:3000", "http://localhost:4000"], // Add all frontend origins
//       methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
//       credentials: true
//     }
//   });

//   // Track online users
//   const activeUsers = new Map<string, string>(); // userId -> socketId

//   io.on("connection", (socket: Socket) => {
//     console.log(`✅ New socket connection: ${ socket.id } `);

//     // User joins with their ID
//     socket.on("userOnline", (userId: string) => {
//       if (!userId) return;
//       activeUsers.set(userId, socket.id);
//       console.log(`👤 User ${ userId } is online with socket ${ socket.id } `);
      
//       // Broadcast online status
//       io.emit("userStatusChange", { userId, status: "online" });
//     });

//     // Join a specific chat room
//     socket.on("joinChat", async (data: { roomId: string; userId: string }) => {
//       try {
//         const { roomId, userId } = data;
        
//         if (!roomId || !userId) {
//           socket.emit("error", { message: "RoomId and userId are required" });
//           return;
//         }

//         // Leave previous rooms (optional - for single active chat)
//         const rooms = Array.from(socket.rooms).filter(r => r !== socket.id);
//         rooms.forEach(room => socket.leave(room));

//         // Join new room
//         await socket.join(roomId);
//         console.log(`🚪 User ${ userId } joined room: ${ roomId } `);

//         // Load previous messages
//         const messages = await MessageModel.find({ roomId })
//           .sort({ createdAt: -1 })
//           .limit(50)
//           .populate("sender", "name avatar")
//           .populate("receiver", "name avatar")
//           .lean();

//         // Send message history to user
//         socket.emit("messageHistory", messages.reverse());

//         // Notify others in room
//         socket.to(roomId).emit("userJoinedRoom", { userId, roomId });

//       } catch (error) {
//         console.error("Error joining chat:", error);
//         socket.emit("error", { message: "Failed to join chat room" });
//       }
//     });

//     // Send message
//     socket.on("sendMessage", async (payload: ISendMessagePayload) => {
//       try {
//         const { roomId, sender, receiver, content, messageType = "text", fileUrl, repliedTo } = payload;

//         // Validation
//         if (!roomId || !sender || !receiver || !content) {
//           socket.emit("error", { message: "Missing required fields" });
//           return;
//         }

//         // Validate ObjectIds
//         if (
//           !mongoose.Types.ObjectId.isValid(sender) ||
//           !mongoose.Types.ObjectId.isValid(receiver)
//         ) {
//           socket.emit("error", { message: "Invalid sender or receiver ID" });
//           return;
//         }

//         // Create message
//         const newMessage = new MessageModel({
//           roomId,
//           sender,
//           receiver,
//           content,
//           messageType,
//           fileUrl,
//           repliedTo: repliedTo || null,
//           read: false
//         });

//         const savedMessage = await newMessage.save();
        
//         // Populate sender/receiver details
//         await savedMessage.populate("sender", "name avatar");
//         await savedMessage.populate("receiver", "name avatar");

//         console.log(`💬 Message sent in room ${ roomId } `);

//         // Broadcast to all users in the room (including sender for confirmation)
//         io.to(roomId).emit("newMessage", savedMessage);

//         // Send notification to receiver if online but not in room
//         const receiverSocketId = activeUsers.get(receiver);
//         if (receiverSocketId) {
//           const receiverSocket = io.sockets.sockets.get(receiverSocketId);
//           if (receiverSocket && !receiverSocket.rooms.has(roomId)) {
//             receiverSocket.emit("messageNotification", {
//               roomId,
//               sender: savedMessage.sender,
//               preview: content.substring(0, 50)
//             });
//           }
//         }

//       } catch (error) {
//         console.error("Error sending message:", error);
//         socket.emit("error", { message: "Failed to send message" });
//       }
//     });

//     // Mark message as read
//     socket.on("markAsRead", async (data: { messageId: string; userId: string }) => {
//       try {
//         const { messageId, userId } = data;
        
//         const message = await MessageModel.findById(messageId);
//         if (message && message.receiver.toString() === userId && !message.read) {
//           message.read = true;
//           message.readAt = new Date();
//           await message.save();

//           // Notify sender
//           const roomId = message.roomId;
//           io.to(roomId).emit("messageRead", { messageId, readAt: message.readAt });
//         }
//       } catch (error) {
//         console.error("Error marking message as read:", error);
//       }
//     });

//     // Typing indicator
//     socket.on("typing", (data: { roomId: string; userId: string; userName: string }) => {
//       socket.to(data.roomId).emit("userTyping", { userId: data.userId, userName: data.userName });
//     });

//     socket.on("stopTyping", (data: { roomId: string; userId: string }) => {
//       socket.to(data.roomId).emit("userStoppedTyping", { userId: data.userId });
//     });

//     // Disconnect
//     socket.on("disconnect", () => {
//       console.log(`❌ Socket disconnected: ${ socket.id } `);
      
//       // Find and remove user from active users
//       for (const [userId, socketId] of activeUsers.entries()) {
//         if (socketId === socket.id) {
//           activeUsers.delete(userId);
//           io.emit("userStatusChange", { userId, status: "offline" });
//           console.log(`👤 User ${ userId } went offline`);
//           break;
//         }
//       }
//     });
//   });

//   return io;
// };
// ```

// ---

// ### ** 2. Frontend: Socket Hook **

// 	```typescript
// // C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\hooks\useSocket.ts
// import { useEffect, useRef, useState } from "react";
// import { Socket } from "socket.io-client";
// import { createSocketConnection } from "../utilits/socket";

// export const useSocket = (userId: string | null) => {
//   const socketRef = useRef<Socket | null>(null);
//   const [isConnected, setIsConnected] = useState(false);

//   useEffect(() => {
//     if (!userId) return;

//     // Create socket connection
//     const socket = createSocketConnection();
//     if (!socket) return;

//     socketRef.current = socket;

//     // Connection handlers
//     socket.on("connect", () => {
//       setIsConnected(true);
//       socket.emit("userOnline", userId);
//     });

//     socket.on("disconnect", () => {
//       setIsConnected(false);
//     });

//     // Cleanup
//     return () => {
//       socket.disconnect();
//     };
//   }, [userId]);

//   return { socket: socketRef.current, isConnected };
// };
// ```

// ---

// ### ** 3. Frontend: Updated ChatWindow with Real - time **

// ```typescript
// // C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\components\chats\chatWindow.tsx
// import React, { useState, useEffect, useRef } from "react";
// import Icon from "../icons/icon";
// import { Socket } from "socket.io-client";

// interface Message {
//   _id: string;
//   content: string;
//   sender: { _id: string; name: string; avatar?: string };
//   receiver: { _id: string; name: string };
//   createdAt: string;
//   read: boolean;
//   messageType: string;
// }

// interface ChatWindowProps {
//   selectedForChat: any;
//   socket: Socket | null;
//   currentUserId: string;
// }

// const ChatWindow = ({ selectedForChat, socket, currentUserId }: ChatWindowProps) => {
//   const [messages, setMessages] = useState<Message[]>([]);
//   const [inputText, setInputText] = useState("");
//   const [isTyping, setIsTyping] = useState(false);
//   const messagesEndRef = useRef<HTMLDivElement>(null);
//   const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

//   // Generate roomId (consistent ordering)
//   const roomId = selectedForChat
//     ? [currentUserId, selectedForChat.id].sort().join("_")
//     : null;

//   // Scroll to bottom
//   const scrollToBottom = () => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   };

//   useEffect(() => {
//     scrollToBottom();
//   }, [messages]);

//   // Join chat room
//   useEffect(() => {
//     if (!socket || !roomId || !selectedForChat) return;

//     socket.emit("joinChat", { roomId, userId: currentUserId });

//     // Listen for message history
//     socket.on("messageHistory", (history: Message[]) => {
//       setMessages(history);
//     });

//     // Listen for new messages
//     socket.on("newMessage", (message: Message) => {
//       setMessages((prev) => [...prev, message]);
      
//       // Mark as read if receiver is current user
//       if (message.receiver._id === currentUserId && !message.read) {
//         socket.emit("markAsRead", { messageId: message._id, userId: currentUserId });
//       }
//     });

//     // Typing indicators
//     socket.on("userTyping", (data: { userId: string; userName: string }) => {
//       if (data.userId !== currentUserId) {
//         setIsTyping(true);
//       }
//     });

//     socket.on("userStoppedTyping", () => {
//       setIsTyping(false);
//     });

//     return () => {
//       socket.off("messageHistory");
//       socket.off("newMessage");
//       socket.off("userTyping");
//       socket.off("userStoppedTyping");
//     };
//   }, [socket, roomId, selectedForChat, currentUserId]);

//   // Send message
//   const handleSendMessage = () => {
//     if (!socket || !inputText.trim() || !roomId || !selectedForChat) return;

//     const messagePayload = {
//       roomId,
//       sender: currentUserId,
//       receiver: selectedForChat.id,
//       content: inputText.trim(),
//       messageType: "text"
//     };

//     socket.emit("sendMessage", messagePayload);
//     setInputText("");
    
//     // Stop typing indicator
//     socket.emit("stopTyping", { roomId, userId: currentUserId });
//   };

//   // Typing indicator
//   const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     setInputText(e.target.value);

//     if (!socket || !roomId) return;

//     // Emit typing event
//     socket.emit("typing", { roomId, userId: currentUserId, userName: "You" });

//     // Clear previous timeout
//     if (typingTimeoutRef.current) {
//       clearTimeout(typingTimeoutRef.current);
//     }

//     // Stop typing after 2 seconds
//     typingTimeoutRef.current = setTimeout(() => {
//       socket.emit("stopTyping", { roomId, userId: currentUserId });
//     }, 2000);
//   };

//   if (!selectedForChat) {
//     return (
//       <div className="flex-1 flex items-center justify-center bg-white rounded-md">
//         <p className="text-gray-400">Select a contact to start chatting</p>
//       </div>
//     );
//   }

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
//               {isTyping ? "Typing..." : "Online"}
//             </p>
//           </div>
//         </div>
//         <button className="text-gray-400">⋮</button>
//       </div>

//       {/* Messages */}
//       <div className="flex-1 p-6 space-y-4 overflow-y-auto">
//         {messages.map((msg) => {
//           const isMe = msg.sender._id === currentUserId;
//           return (
//             <div
//               key={msg._id}
//               className={`flex ${ isMe ? "justify-end" : "justify-start" } `}
//             >
//               <div
//                 className={`max - w - [60 %] px - 4 py - 2 rounded - lg text - sm ${
// 	isMe
// 		? "bg-chat-right text-gray-900"
// 		: "bg-chat-left text-gray-900"
// } `}
//               >
//                 <p>{msg.content}</p>
//                 <span className="block text-right text-xs text-gray-400 mt-1">
//                   {new Date(msg.createdAt).toLocaleTimeString("en-US", {
//                     hour: "2-digit",
//                     minute: "2-digit"
//                   })}
//                   {isMe && (
//                     <span className="ml-1">{msg.read ? "✓✓" : "✓"}</span>
//                   )}
//                 </span>
//               </div>
//             </div>
//           );
//         })}
//         <div ref={messagesEndRef} />
//       </div>

//       {/* Input */}
//       <div className="mx-4 flex items-center">
//         <input
//           placeholder="Type your text..."
//           value={inputText}
//           onChange={handleInputChange}
//           onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
//           className="w-full h-15 pl-4 pr-8 py-2 rounded-l-md border border-chat-input-border bg-chat-input/20 focus:outline-none mb-4"
//         />
//         <button
//           onClick={handleSendMessage}
//           className="bg-primary text-white px-4 py-2 rounded-r-md hover:bg-primary/50 mb-4 h-15"
//         >
//           <Icon name="Send" className="w-5 h-5 inline-block ml-1" />
//         </button>
//       </div>
//     </div>
//   );
// };

// export default ChatWindow;
// ```

// ---

// ### ** 4. Frontend: Updated MessagePage **

// 	```typescript
// // C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\components\chats\messagePage.tsx
// import React, { useState } from "react";
// import ContactList from "./contactList";
// import ChatWindow from "./chatWindow";
// import { useSocket } from "../../hooks/useSocket";

// const chatContacts = [
//   {
//     id: "675a1b2c3d4e5f6g7h8i9j0k", // MongoDB ObjectId format
//     name: "Steve Smith",
//     message: "I am fine. How can I help you?",
//     time: "10:30 am",
//     avatar: "https://i.pravatar.cc/40?img=1",
//     unread: 1,
//     active: false,
//   },
//   {
//     id: "675a1b2c3d4e5f6g7h8i9j0l",
//     name: "Indranil Sen",
//     message: "Start learning from scratch",
//     time: "09:45 am",
//     avatar: "https://i.pravatar.cc/40?img=2",
//     unread: 1,
//     active: true,
//   },
// ];

// const MessagePage = () => {
//   const [selectedForChat, setSelectedForChat] = useState<any>(null);
  
//   // Get current user ID from your auth context/state
//   const currentUserId = "675a1b2c3d4e5f6g7h8i9j0m"; // Replace with actual user ID
  
//   // Initialize socket
//   const { socket, isConnected } = useSocket(currentUserId);

//   return (
//     <div className="flex gap-4 h-[calc(100vh-154px)]">
//       <ContactList
//         selectedForChat={selectedForChat}
//         setSelectedForChat={setSelectedForChat}
//         contacts={chatContacts}
//       />
//       <ChatWindow
//         selectedForChat={selectedForChat}
//         socket={socket}
//         currentUserId={currentUserId}
//       />
//       {!isConnected && (
//         <div className="fixed bottom-4 right-4 bg-red-500 text-white px-4 py-2 rounded-md">
//           Disconnected
//         </div>
//       )}
//     </div>
//   );
// };

// export default MessagePage;
// ```

// ---

// ### ** 5. Environment Configuration **

// 	```env
// # C:\xampp\htdocs\node project\rentmatch_web_app_typescript\.env
// REACT_APP_SOCKET_URL=http://localhost:4000
// ```

// ---

// ## 🎯 ** Key Features Implemented **

// ✅ ** Room - based chat ** with consistent roomId generation  
// ✅ ** Real - time messaging ** with Socket.IO  
// ✅ ** Message persistence ** in MongoDB  
// ✅ ** Read receipts ** (single / double checkmarks)  
// ✅ ** Typing indicators **  
// ✅ ** Online / offline status **  
// ✅ ** Message history ** on room join  
// ✅ ** Notifications ** for users not in active room  
// ✅ ** Error handling ** and validation

// ---

// ## 🚀 ** Testing Steps **

// 	1. ** Start Backend **: `npm run dev`(port 4000 / 5015)
// 2. ** Start Frontend **: `npm start`(port 3000)
// 3. ** Open two browser windows ** with different users
// 4. ** Select same contact ** in both windows
// 5. ** Send messages ** - should appear in real - time
// 6. ** Check MongoDB ** - messages should be stored

// ---

// ## 📝 ** Additional Improvements(Optional) **

// 	1. ** Message Pagination **: Load older messages on scroll
// 2. ** File Upload **: Support images / files
// 3. ** Message Reactions **: Emoji reactions
// 4. ** Delete Messages **: Soft delete with `deletedAt`
// 5. ** Group Chats **: Multi - user rooms
// 6. ** Push Notifications **: Browser notifications

// Would you like me to implement any of these additional features ?