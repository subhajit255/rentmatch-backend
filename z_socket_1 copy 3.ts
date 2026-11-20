// https://aistudio.google.com/
// PART 1: Backend (Node.js)
// Create/Update this file in your backend project. I have fixed the imports and added Room logic + Database saving.
// File: src/services/chatService/chatService.ts

// import { Server, Socket } from "socket.io";
// // Ensure this path points to your actual Mongoose Model
// import MessageModel from "../../model/models/service/chat/messag.model";

// export const ChatService = (httpServer: any) => {
//     const io = new Server(httpServer, {
//         cors: {
//             // Allow your frontend URL here. If React is on 3000:
//             origin: ["http://localhost:3000", "http://localhost:5173"],
//             methods: ["GET", "POST"]
//         }
//     });

//     io.on("connection", (socket: Socket) => {
//         console.log(`User Connected: ${socket.id}`);

//         // 1. Join a specific Chat Room
//         socket.on("join_room", async (roomId: string) => {
//             socket.join(roomId);
//             console.log(`User ${socket.id} joined room: ${roomId}`);

//             try {
//                 // 2. Fetch Chat History from MongoDB
//                 const history = await MessageModel.find({ roomId: roomId })
//                     .sort({ createdAt: 1 }) // Oldest first
//                     .populate("sender", "name avatar") // Optional: populate sender details
//                     .lean();

//                 // Send history back to the user who just joined
//                 socket.emit("load_history", history);
//             } catch (error) {
//                 console.error("Error loading history:", error);
//             }
//         });

//         // 3. Handle Sending Messages
//         socket.on("send_message", async (data: any) => {
//             // data should look like: { roomId, sender, content, time, ... }
//             console.log("Message received:", data);

//             try {
//                 // Save to MongoDB
//                 const newMessage = new MessageModel({
//                     roomId: data.roomId,
//                     sender: data.sender, // Ensure this is an ObjectId string
//                     content: data.content,
//                     messageType: "text",
//                     read: false,
//                 });

//                 const savedMessage = await newMessage.save();

//                 // Emit to EVERYONE in that specific room (including sender)
//                 io.to(data.roomId).emit("receive_message", savedMessage);

//             } catch (error) {
//                 console.error("Error saving message:", error);
//             }
//         });

//         socket.on("disconnect", () => {
//             console.log("User Disconnected", socket.id);
//         });
//     });
// };

// PART 2: Frontend (React)
// We need to restructure MessagePage to handle the socket connection and pass data down to the children.
// Assumption: You have a logged-in user. I will create a constant CURRENT_USER_ID for testing. In your real app, get this from Redux/Context/LocalStorage.
// 1. Frontend Socket Utility
// File: src/utilits/socket.tsx (Keep mostly as is, just ensure URL is correct)
// code
// TypeScript
// import io from "socket.io-client";

// export const createSocketConnection = () => {
//   const socketUrl = process.env.REACT_APP_SOCKET_URL || "http://localhost:4000"; // Fallback to backend port

//   const socket = io(socketUrl, {
//     transports: ["websocket"],
//     reconnection: true,
//   });

//   return socket;
// };
// 2. Message Page (Controller Logic)
// This component manages the state and socket listeners.
// File: src/components/chats/messagePage.tsx
// code
// Tsx
// import React, { useEffect, useState, useMemo } from "react";
// import ContactList from "./contactList";
// import ChatWindow from "./chatWindow";
// import { createSocketConnection } from "../../utilits/socket";

// // HARDCODED FOR TESTING - Replace with actual logged-in user ID
// const CURRENT_USER_ID = "65d4c1234567890abcdef123";

// const chatContacts = [
//   {
//     id: "65d4c9876543210abcdef987", // Example Mongo ObjectId
//     name: "Steve Smith",
//     avatar: "https://i.pravatar.cc/40?img=1",
//     active: true,
//   },
//   {
//     id: "65d4c5555555555abcdef555",
//     name: "Indranil Sen",
//     avatar: "https://i.pravatar.cc/40?img=2",
//     active: true,
//   }
// ];

// const MessagePage = () => {
//   const [selectedForChat, setSelectedForChat] = useState<any>(null);
//   const [messageList, setMessageList] = useState<any[]>([]);
//   const [socket, setSocket] = useState<any>(null);

//   // 1. Initialize Socket on Mount
//   useEffect(() => {
//     const newSocket = createSocketConnection();
//     setSocket(newSocket);

//     return () => {
//       newSocket?.disconnect();
//     };
//   }, []);

//   // 2. Listen for Incoming Messages
//   useEffect(() => {
//     if (!socket) return;

//     // Listener for real-time messages
//     socket.on("receive_message", (data: any) => {
//       setMessageList((prev) => [...prev, data]);
//     });

//     // Listener for history loading
//     socket.on("load_history", (history: any[]) => {
//       setMessageList(history);
//     });

//     return () => {
//       socket.off("receive_message");
//       socket.off("load_history");
//     };
//   }, [socket]);

//   // 3. Generate Room ID and Join Room when contact changes
//   useEffect(() => {
//     if (socket && selectedForChat) {
//       // Create a unique Room ID based on two user IDs (sorted to ensure consistency)
//       // e.g., "UserA_UserB" is the same room as "UserB_UserA"
//       const roomId = [CURRENT_USER_ID, selectedForChat.id].sort().join("_");

//       // Clear previous messages before joining new room
//       setMessageList([]);

//       // Emit join event
//       socket.emit("join_room", roomId);
//     }
//   }, [selectedForChat, socket]);

//   // 4. Send Message Function
//   const sendMessage = (text: string) => {
//     if (!socket || !selectedForChat || !text.trim()) return;

//     const roomId = [CURRENT_USER_ID, selectedForChat.id].sort().join("_");

//     const messageData = {
//       roomId: roomId,
//       sender: CURRENT_USER_ID,
//       receiver: selectedForChat.id,
//       content: text,
//       time: new Date().toLocaleTimeString(),
//     };

//     // Emit to server
//     socket.emit("send_message", messageData);
//   };

//   return (
//     <div className="flex gap-4 h-[calc(100vh-154px)]">
//       <ContactList
//         selectedForChat={selectedForChat}
//         setSelectedForChat={setSelectedForChat}
//         contacts={chatContacts}
//       />
//       <ChatWindow
//         selectedForChat={selectedForChat}
//         messages={messageList}
//         sendMessage={sendMessage}
//         currentUserId={CURRENT_USER_ID}
//       />
//     </div>
//   );
// };

// export default MessagePage;
// 3. Chat Window (UI Display)
// Updated to receive messages as props and handle input.
// File: src/components/chats/chatWindow.tsx
// code
// Tsx
// import React, { useState, useEffect, useRef } from "react";
// import Icon from "../icons/icon";

// interface ChatWindowProps {
//   selectedForChat: any;
//   messages: any[];
//   sendMessage: (text: string) => void;
//   currentUserId: string;
// }

// const ChatWindow: React.FC<ChatWindowProps> = ({
//   selectedForChat,
//   messages,
//   sendMessage,
//   currentUserId
// }) => {
//   const [currentMessage, setCurrentMessage] = useState("");
//   const scrollRef = useRef<HTMLDivElement>(null);

//   // Auto-scroll to bottom when messages change
//   useEffect(() => {
//     scrollRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [messages]);

//   const handleSend = () => {
//     if (currentMessage.trim() !== "") {
//       sendMessage(currentMessage);
//       setCurrentMessage("");
//     }
//   };

//   const handleKeyPress = (e: React.KeyboardEvent) => {
//     if (e.key === "Enter") handleSend();
//   };

//   if (!selectedForChat) {
//     return (
//       <div className="flex-1 flex items-center justify-center bg-white rounded-md text-gray-500">
//         Select a contact to start chatting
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
//             alt="avatar"
//           />
//           <div>
//             <h3 className="font-semibold text-sm">{selectedForChat?.name}</h3>
//             <p className="text-xs text-green-500">Online</p>
//           </div>
//         </div>
//       </div>

//       {/* Messages */}
//       <div className="flex-1 p-6 space-y-4 overflow-y-auto">
//         {messages.map((msg, index) => {
//             // Determine if the message is sent by 'me'
//             // Handle both populated object or direct ID string from backend
//             const senderId = typeof msg.sender === 'object' ? msg.sender._id : msg.sender;
//             const isMe = senderId === currentUserId;

//             return (
//               <div
//                 key={msg._id || index}
//                 className={`flex ${isMe ? "justify-end" : "justify-start"}`}
//               >
//                 <div
//                   className={`max-w-[60%] px-4 py-2 rounded-lg text-sm ${
//                     isMe
//                       ? "bg-blue-500 text-white" // Changed colors for clarity
//                       : "bg-gray-200 text-gray-900"
//                   }`}
//                 >
//                   <p>{msg.content}</p>
//                   <span className={`block text-right text-xs mt-1 ${isMe ? "text-blue-100" : "text-gray-500"}`}>
//                     {new Date(msg.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
//                   </span>
//                 </div>
//               </div>
//             );
//         })}
//         <div ref={scrollRef} />
//       </div>

//       {/* Input */}
//       <div className="mx-4 flex items-center pb-4">
//         <input
//           value={currentMessage}
//           onChange={(e) => setCurrentMessage(e.target.value)}
//           onKeyPress={handleKeyPress}
//           placeholder="Type your text..."
//           className="w-full h-10 pl-4 pr-4 py-2 rounded-l-md border border-gray-300 focus:outline-none"
//         />
//         <button
//           onClick={handleSend}
//           className="bg-blue-600 text-white px-4 h-10 rounded-r-md hover:bg-blue-700 flex items-center justify-center"
//         >
//           <Icon name="Send" className="w-5 h-5" />
//         </button>
//       </div>
//     </div>
//   );
// };

// export default ChatWindow;
// 4. Contact List
// No major logic changes needed here, just ensure onClick sets the user correctly. Your existing code for this looked fine, but ensure the chatContacts array contains valid IDs that match your Database logic or the mock IDs used in MessagePage.
// Summary of Changes:
// Room Generation: In frontend useEffect, we generate roomId = [uid1, uid2].sort().join("_"). This ensures that whether User A clicks User B, or User B clicks User A, they land in the exact same room.
// Database Integration: The Backend now saves the message to MongoDB immediately upon receiving it.
// History Loading: When join_room is called, the backend queries MongoDB and emits load_history.
// State Management: The frontend messages state is now dynamic, listening for receive_message.
// Next Steps:
// Ensure your MessageModel schema file path is correct in the backend ChatService.
// Replace CURRENT_USER_ID in MessagePage.tsx with the actual ID from your authentication provider.
// Run both servers and check the console logs for "User joined room..." messages.
