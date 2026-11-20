// https://www.genspark.ai/
// # Complete Online / Offline Status Component

// I'll create a comprehensive solution with multiple components and real-time status updates.

// ---

// ## ** 1. Core Status Hook **

//   ```typescript
// // C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\hooks\useUserStatus.ts
// import { useState, useEffect } from "react";
// import { Socket } from "socket.io-client";

// interface UserStatus {
//   [userId: string]: "online" | "offline" | "away";
// }

// interface LastSeen {
//   [userId: string]: Date | null;
// }

// export const useUserStatus = (socket: Socket | null, userIds: string[]) => {
//   const [userStatus, setUserStatus] = useState<UserStatus>({});
//   const [lastSeen, setLastSeen] = useState<LastSeen>({});

//   useEffect(() => {
//     if (!socket || userIds.length === 0) return;

//     // Request initial status for all users
//     socket.emit("getUsersStatus", userIds);

//     // Listen for initial status response
//     socket.on("usersStatusResponse", (statusData: UserStatus) => {
//       setUserStatus(statusData);
//     });

//     // Listen for status changes
//     socket.on("userStatusChange", (data: { userId: string; status: "online" | "offline" | "away"; lastSeen?: Date }) => {
//       setUserStatus((prev) => ({
//         ...prev,
//         [data.userId]: data.status
//       }));

//       if (data.lastSeen) {
//         setLastSeen((prev) => ({
//           ...prev,
//           [data.userId]: new Date(data.lastSeen)
//         }));
//       }
//     });

//     return () => {
//       socket.off("usersStatusResponse");
//       socket.off("userStatusChange");
//     };
//   }, [socket, userIds.join(",")]);

//   const getStatus = (userId: string): "online" | "offline" | "away" => {
//     return userStatus[userId] || "offline";
//   };

//   const getLastSeen = (userId: string): Date | null => {
//     return lastSeen[userId] || null;
//   };

//   return { userStatus, getStatus, getLastSeen };
// };
// ```

// ---

// ## ** 2. Status Indicator Component **

//   ```typescript
// // C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\components\common\StatusIndicator.tsx
// import React from "react";

// interface StatusIndicatorProps {
//   status: "online" | "offline" | "away";
//   size?: "sm" | "md" | "lg";
//   showPulse?: boolean;
//   className?: string;
// }

// const StatusIndicator: React.FC<StatusIndicatorProps> = ({
//   status,
//   size = "md",
//   showPulse = true,
//   className = ""
// }) => {
//   const sizeClasses = {
//     sm: "w-2 h-2",
//     md: "w-3 h-3",
//     lg: "w-4 h-4"
//   };

//   const statusColors = {
//     online: "bg-green-500",
//     offline: "bg-gray-400",
//     away: "bg-yellow-500"
//   };

//   const pulseColors = {
//     online: "bg-green-400",
//     offline: "bg-gray-300",
//     away: "bg-yellow-400"
//   };

//   return (
//     <div className={`relative inline - flex ${ className } `}>
//       {/* Main dot */}
//       <span
//         className={`
//           ${ sizeClasses[size] } 
//           ${ statusColors[status] }
// rounded - full
// border - 2
// border - white
// relative
// z - 10
//   `}
//       />
      
//       {/* Pulse animation (only for online status) */}
//       {showPulse && status === "online" && (
//         <span
//           className={`
// absolute 
//             ${ sizeClasses[size] } 
//             ${ pulseColors[status] }
// rounded - full
// animate - ping
// opacity - 75
//   `}
//         />
//       )}
//     </div>
//   );
// };

// export default StatusIndicator;
// ```

// ---

// ## ** 3. User Avatar with Status **

// ```typescript
// // C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\components\common\UserAvatar.tsx
// import React from "react";
// import StatusIndicator from "./StatusIndicator";

// interface UserAvatarProps {
//   avatar?: string;
//   name: string;
//   status?: "online" | "offline" | "away";
//   size?: "sm" | "md" | "lg" | "xl";
//   showStatus?: boolean;
//   statusPosition?: "bottom-right" | "bottom-left" | "top-right" | "top-left";
//   onClick?: () => void;
//   className?: string;
// }

// const UserAvatar: React.FC<UserAvatarProps> = ({
//   avatar,
//   name,
//   status = "offline",
//   size = "md",
//   showStatus = true,
//   statusPosition = "bottom-right",
//   onClick,
//   className = ""
// }) => {
//   const sizeClasses = {
//     sm: "w-8 h-8",
//     md: "w-10 h-10",
//     lg: "w-12 h-12",
//     xl: "w-16 h-16"
//   };

//   const statusSizes = {
//     sm: "sm" as const,
//     md: "sm" as const,
//     lg: "md" as const,
//     xl: "md" as const
//   };

//   const statusPositionClasses = {
//     "bottom-right": "bottom-0 right-0",
//     "bottom-left": "bottom-0 left-0",
//     "top-right": "top-0 right-0",
//     "top-left": "top-0 left-0"
//   };

//   const getInitials = (name: string) => {
//     return name
//       .split(" ")
//       .map((n) => n[0])
//       .join("")
//       .toUpperCase()
//       .slice(0, 2);
//   };

//   return (
//     <div
//       className={`relative inline - block ${ className } ${ onClick ? "cursor-pointer" : "" } `}
//       onClick={onClick}
//     >
//       {/* Avatar */}
//       {avatar ? (
//         <img
//           src={avatar}
//           alt={name}
//           className={`${ sizeClasses[size] } rounded - full object - cover ring - 2 ring - white`}
//         />
//       ) : (
//         <div
//           className={`
//             ${ sizeClasses[size] }
// rounded - full
// bg - gradient - to - br
// from - blue - 400
// to - blue - 600
// flex
// items - center
// justify - center
// text - white
// font - semibold
// ring - 2
// ring - white
//   `}
//         >
//           <span className={size === "sm" ? "text-xs" : size === "xl" ? "text-lg" : "text-sm"}>
//             {getInitials(name)}
//           </span>
//         </div>
//       )}

//       {/* Status indicator */}
//       {showStatus && (
//         <div className={`absolute ${ statusPositionClasses[statusPosition] } translate - x - 0.5 translate - y - 0.5`}>
//           <StatusIndicator status={status} size={statusSizes[size]} />
//         </div>
//       )}
//     </div>
//   );
// };

// export default UserAvatar;
// ```

// ---

// ## ** 4. Status Text Component **

//   ```typescript
// // C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\components\common\StatusText.tsx
// import React from "react";
// import StatusIndicator from "./StatusIndicator";

// interface StatusTextProps {
//   status: "online" | "offline" | "away";
//   lastSeen?: Date | null;
//   showIndicator?: boolean;
//   showLastSeen?: boolean;
//   className?: string;
// }

// const StatusText: React.FC<StatusTextProps> = ({
//   status,
//   lastSeen,
//   showIndicator = true,
//   showLastSeen = true,
//   className = ""
// }) => {
//   const getStatusText = () => {
//     if (status === "online") return "Online";
//     if (status === "away") return "Away";
    
//     if (status === "offline" && lastSeen && showLastSeen) {
//       return getLastSeenText(lastSeen);
//     }
    
//     return "Offline";
//   };

//   const getLastSeenText = (date: Date) => {
//     const now = new Date();
//     const diffMs = now.getTime() - date.getTime();
//     const diffMins = Math.floor(diffMs / 60000);
//     const diffHours = Math.floor(diffMs / 3600000);
//     const diffDays = Math.floor(diffMs / 86400000);

//     if (diffMins < 1) return "Just now";
//     if (diffMins < 60) return `${ diffMins }m ago`;
//     if (diffHours < 24) return `${ diffHours }h ago`;
//     if (diffDays < 7) return `${ diffDays }d ago`;
    
//     return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
//   };

//   const textColors = {
//     online: "text-green-600",
//     offline: "text-gray-500",
//     away: "text-yellow-600"
//   };

//   return (
//     <div className={`flex items - center gap - 1.5 ${ className } `}>
//       {showIndicator && <StatusIndicator status={status} size="sm" showPulse={status === "online"} />}
//       <span className={`text - xs font - medium ${ textColors[status] } `}>
//         {getStatusText()}
//       </span>
//     </div>
//   );
// };

// export default StatusText;
// ```

// ---

// ## ** 5. Updated Contact List with Status **

// ```typescript
// // C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\components\chats\contactList.tsx
// import React, { useMemo } from "react";
// import UserAvatar from "../common/UserAvatar";
// import StatusText from "../common/StatusText";
// import { useUserStatus } from "../../hooks/useUserStatus";
// import { Socket } from "socket.io-client";

// interface Contact {
//   id: string;
//   name: string;
//   message: string;
//   time: string;
//   avatar?: string;
//   unread?: number;
// }

// interface ContactListProps {
//   setSelectedForChat: (contact: Contact) => void;
//   contacts: Contact[];
//   selectedForChat: Contact | null;
//   socket: Socket | null;
// }

// const ContactList: React.FC<ContactListProps> = ({
//   setSelectedForChat,
//   contacts,
//   selectedForChat,
//   socket
// }) => {
//   const [searchQuery, setSearchQuery] = React.useState("");

//   // Get all user IDs
//   const userIds = useMemo(() => contacts.map((c) => c.id), [contacts]);

//   // Use status hook
//   const { getStatus, getLastSeen } = useUserStatus(socket, userIds);

//   // Filter contacts
//   const filteredContacts = useMemo(() => {
//     if (!searchQuery) return contacts;
//     return contacts.filter((c) =>
//       c.name.toLowerCase().includes(searchQuery.toLowerCase())
//     );
//   }, [contacts, searchQuery]);

//   // Sort contacts (online first)
//   const sortedContacts = useMemo(() => {
//     return [...filteredContacts].sort((a, b) => {
//       const statusA = getStatus(a.id);
//       const statusB = getStatus(b.id);
      
//       if (statusA === "online" && statusB !== "online") return -1;
//       if (statusA !== "online" && statusB === "online") return 1;
//       if (statusA === "away" && statusB === "offline") return -1;
//       if (statusA === "offline" && statusB === "away") return 1;
      
//       return 0;
//     });
//   }, [filteredContacts, getStatus]);

//   return (
//     <div className="w-1/3 bg-white border-r flex flex-col rounded-md shadow-lg">
//       {/* Header */}
//       <div className="p-4 border-b">
//         <h2 className="text-lg font-bold text-gray-800 mb-3">Messages</h2>
//         <input
//           placeholder="Search by name"
//           value={searchQuery}
//           onChange={(e) => setSearchQuery(e.target.value)}
//           className="w-full px-3 py-2 rounded-md border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
//         />
//       </div>

//       {/* Contact items */}
//       <div className="flex-1 overflow-y-auto gap-1 flex flex-col px-2 py-2">
//         {sortedContacts.length === 0 ? (
//           <div className="flex items-center justify-center h-32 text-gray-400">
//             No contacts found
//           </div>
//         ) : (
//           sortedContacts.map((c) => {
//             const status = getStatus(c.id);
//             const lastSeen = getLastSeen(c.id);
//             const isSelected = selectedForChat?.id === c.id;

//             return (
//               <div
//                 key={c.id}
//                 className={`
//                   flex items - center gap - 3 px - 3 py - 3 cursor - pointer
// hover: bg - gray - 50 rounded - lg transition - all duration - 200
//                   ${ isSelected ? "bg-blue-50 border-2 border-blue-500 shadow-sm" : "border border-transparent" }
// `}
//                 onClick={() => setSelectedForChat(c)}
//               >
//                 {/* Avatar with status */}
//                 <div className="relative flex-shrink-0">
//                   <UserAvatar
//                     avatar={c.avatar}
//                     name={c.name}
//                     status={status}
//                     size="md"
//                     showStatus={true}
//                   />
//                 </div>

//                 {/* Text content */}
//                 <div className="flex-1 min-w-0">
//                   <div className="flex justify-between items-start mb-1">
//                     <h4 className="text-sm font-semibold text-gray-900 truncate">
//                       {c.name}
//                     </h4>
//                     <span className="text-xs text-gray-400 flex-shrink-0 ml-2">
//                       {c.time}
//                     </span>
//                   </div>
                  
//                   {/* Message preview */}
//                   <p className="text-xs text-gray-500 truncate mb-1">
//                     {c.message}
//                   </p>

//                   {/* Status text */}
//                   <StatusText
//                     status={status}
//                     lastSeen={lastSeen}
//                     showIndicator={false}
//                     showLastSeen={true}
//                   />
//                 </div>

//                 {/* Unread badge */}
//                 {c.unread && c.unread > 0 && (
//                   <div className="flex-shrink-0">
//                     <span className="bg-red-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
//                       {c.unread > 9 ? "9+" : c.unread}
//                     </span>
//                   </div>
//                 )}
//               </div>
//             );
//           })
//         )}
//       </div>
//     </div>
//   );
// };

// export default ContactList;
// ```

// ---

// ## ** 6. Updated Chat Window Header **

//   ```typescript
// // C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\components\chats\ChatHeader.tsx
// import React from "react";
// import UserAvatar from "../common/UserAvatar";
// import StatusText from "../common/StatusText";

// interface ChatHeaderProps {
//   selectedForChat: any;
//   status: "online" | "offline" | "away";
//   lastSeen: Date | null;
//   isTyping: boolean;
//   onMenuClick?: () => void;
// }

// const ChatHeader: React.FC<ChatHeaderProps> = ({
//   selectedForChat,
//   status,
//   lastSeen,
//   isTyping,
//   onMenuClick
// }) => {
//   if (!selectedForChat) {
//     return (
//       <div className="px-6 py-4 border-b bg-gray-50 rounded-t-md">
//         <p className="text-gray-400">Select a contact to start chatting</p>
//       </div>
//     );
//   }

//   return (
//     <div className="px-6 py-4 border-b flex items-center justify-between bg-white rounded-t-md shadow-sm">
//       <div className="flex items-center gap-3">
//         {/* Avatar with online status */}
//         <UserAvatar
//           avatar={selectedForChat.avatar}
//           name={selectedForChat.name}
//           status={status}
//           size="lg"
//           showStatus={true}
//         />

//         {/* User info */}
//         <div>
//           <h3 className="font-semibold text-base text-gray-900">
//             {selectedForChat.name}
//           </h3>
          
//           {/* Status or typing indicator */}
//           {isTyping ? (
//             <div className="flex items-center gap-1.5">
//               <div className="flex gap-1">
//                 <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
//                 <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
//                 <span className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
//               </div>
//               <span className="text-xs text-blue-600 font-medium">Typing...</span>
//             </div>
//           ) : (
//             <StatusText
//               status={status}
//               lastSeen={lastSeen}
//               showIndicator={true}
//               showLastSeen={true}
//             />
//           )}
//         </div>
//       </div>

//       {/* Menu button */}
//       <button
//         onClick={onMenuClick}
//         className="text-gray-400 hover:text-gray-600 transition-colors p-2 hover:bg-gray-100 rounded-full"
//       >
//         <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
//           <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
//         </svg>
//       </button>
//     </div>
//   );
// };

// export default ChatHeader;
// ```

// ---

// ## ** 7. Updated Chat Window(Integration) **

//   ```typescript
// // C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\components\chats\chatWindow.tsx
// import React, { useState, useEffect, useRef } from "react";
// import Icon from "../icons/icon";
// import { Socket } from "socket.io-client";
// import ChatHeader from "./ChatHeader";
// import { useUserStatus } from "../../hooks/useUserStatus";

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

// const ChatWindow: React.FC<ChatWindowProps> = ({
//   selectedForChat,
//   socket,
//   currentUserId
// }) => {
//   const [messages, setMessages] = useState<Message[]>([]);
//   const [inputText, setInputText] = useState("");
//   const [isTyping, setIsTyping] = useState(false);
//   const messagesEndRef = useRef<HTMLDivElement>(null);
//   const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

//   // Get user status
//   const userIds = selectedForChat ? [selectedForChat.id] : [];
//   const { getStatus, getLastSeen } = useUserStatus(socket, userIds);
//   const status = selectedForChat ? getStatus(selectedForChat.id) : "offline";
//   const lastSeen = selectedForChat ? getLastSeen(selectedForChat.id) : null;

//   const roomId = selectedForChat
//     ? [currentUserId, selectedForChat.id].sort().join("_")
//     : null;

//   const scrollToBottom = () => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   };

//   useEffect(() => {
//     scrollToBottom();
//   }, [messages]);

//   useEffect(() => {
//     if (!socket || !roomId || !selectedForChat) return;

//     socket.emit("joinChat", { roomId, userId: currentUserId });

//     socket.on("messageHistory", (history: Message[]) => {
//       setMessages(history);
//     });

//     socket.on("newMessage", (message: Message) => {
//       setMessages((prev) => [...prev, message]);

//       if (message.receiver._id === currentUserId && !message.read) {
//         socket.emit("markAsRead", { messageId: message._id, userId: currentUserId });
//       }
//     });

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

//     socket.emit("stopTyping", { roomId, userId: currentUserId });
//   };

//   const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     setInputText(e.target.value);

//     if (!socket || !roomId) return;

//     socket.emit("typing", { roomId, userId: currentUserId, userName: "You" });

//     if (typingTimeoutRef.current) {
//       clearTimeout(typingTimeoutRef.current);
//     }

//     typingTimeoutRef.current = setTimeout(() => {
//       socket.emit("stopTyping", { roomId, userId: currentUserId });
//     }, 2000);
//   };

//   if (!selectedForChat) {
//     return (
//       <div className="flex-1 flex items-center justify-center bg-white rounded-md">
//         <div className="text-center">
//           <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
//             <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
//             </svg>
//           </div>
//           <p className="text-gray-500 font-medium">Select a contact to start chatting</p>
//           <p className="text-gray-400 text-sm mt-2">Choose someone from the contact list</p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="flex-1 flex flex-col bg-white rounded-md shadow-lg">
//       {/* Header with status */}
//       <ChatHeader
//         selectedForChat={selectedForChat}
//         status={status}
//         lastSeen={lastSeen}
//         isTyping={isTyping}
//       />

//       {/* Messages */}
//       <div className="flex-1 p-6 space-y-4 overflow-y-auto bg-gray-50">
//         {messages.map((msg) => {
//           const isMe = msg.sender._id === currentUserId;
//           return (
//             <div
//               key={msg._id}
//               className={`flex ${ isMe ? "justify-end" : "justify-start" } `}
//             >
//               <div
//                 className={`max - w - [60 %] px - 4 py - 2 rounded - lg text - sm shadow - sm ${
//   isMe
//     ? "bg-blue-500 text-white rounded-br-none"
//     : "bg-white text-gray-900 border rounded-bl-none"
// } `}
//               >
//                 <p className="break-words">{msg.content}</p>
//                 <span
//                   className={`block text - right text - xs mt - 1 ${
//   isMe ? "text-blue-100" : "text-gray-400"
// } `}
//                 >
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
//       <div className="p-4 bg-white border-t">
//         <div className="flex items-center gap-2">
//           <input
//             placeholder="Type your message..."
//             value={inputText}
//             onChange={handleInputChange}
//             onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
//             className="flex-1 px-4 py-3 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//           />
//           <button
//             onClick={handleSendMessage}
//             disabled={!inputText.trim()}
//             className="bg-blue-500 text-white p-3 rounded-full hover:bg-blue-600 transition-colors disabled:bg-gray-300 disabled:cursor-not-allowed"
//           >
//             <Icon name="Send" className="w-5 h-5" />
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default ChatWindow;
// ```

// ---

// ## ** 8. Updated Backend Socket Handler **

//   ```typescript
// // Add to C:\xampp\htdocs\node project\RentMatch\src\services\chatService\chatService.ts

// // Add this inside the ChatService function, after the activeUsers Map declaration:

// // Handle getUsersStatus request
// socket.on("getUsersStatus", (userIds: string[]) => {
//   const statusData: { [key: string]: "online" | "offline" | "away" } = {};
  
//   userIds.forEach((userId) => {
//     statusData[userId] = activeUsers.has(userId) ? "online" : "offline";
//   });
  
//   socket.emit("usersStatusResponse", statusData);
// });

// // Update userOnline handler to broadcast to all:
// socket.on("userOnline", (userId: string) => {
//   if (!userId) return;
//   activeUsers.set(userId, socket.id);
//   console.log(`👤 User ${ userId } is online with socket ${ socket.id } `);
  
//   // Broadcast to ALL connected clients (not just the user)
//   io.emit("userStatusChange", { userId, status: "online" });
// });

// // Update disconnect handler to include lastSeen:
// socket.on("disconnect", () => {
//   console.log(`❌ Socket disconnected: ${ socket.id } `);
  
//   for (const [userId, socketId] of activeUsers.entries()) {
//     if (socketId === socket.id) {
//       activeUsers.delete(userId);
//       io.emit("userStatusChange", { 
//         userId, 
//         status: "offline",
//         lastSeen: new Date()
//       });
//       console.log(`👤 User ${ userId } went offline`);
//       break;
//     }
//   }
// });
// ```

// ---

// ## ** 9. Tailwind Animation Configuration **

//   ```javascript
// // Add to tailwind.config.js
// module.exports = {
//   // ... existing config
//   theme: {
//     extend: {
//       animation: {
//         'ping': 'ping 1s cubic-bezier(0, 0, 0.2, 1) infinite',
//         'bounce': 'bounce 1s infinite',
//       },
//       keyframes: {
//         ping: {
//           '75%, 100%': {
//             transform: 'scale(2)',
//             opacity: '0',
//           },
//         },
//         bounce: {
//           '0%, 100%': {
//             transform: 'translateY(-25%)',
//             animationTimingFunction: 'cubic-bezier(0.8, 0, 1, 1)',
//           },
//           '50%': {
//             transform: 'translateY(0)',
//             animationTimingFunction: 'cubic-bezier(0, 0, 0.2, 1)',
//           },
//         },
//       },
//     },
//   },
//   // ... rest of config
// }
// ```

// ---

// ## ** 10. Updated MessagePage(Final Integration) **

//   ```typescript
// // C:\xampp\htdocs\node project\rentmatch_web_app_typescript\src\components\chats\messagePage.tsx
// import React, { useState } from "react";
// import ContactList from "./contactList";
// import ChatWindow from "./chatWindow";
// import { useSocket } from "../../hooks/useSocket";

// const chatContacts = [
//   {
//     id: "675a1b2c3d4e5f6g7h8i9j0k",
//     name: "Steve Smith",
//     message: "I am fine. How can I help you?",
//     time: "10:30 am",
//     avatar: "https://i.pravatar.cc/40?img=1",
//     unread: 1,
//   },
//   {
//     id: "675a1b2c3d4e5f6g7h8i9j0l",
//     name: "Indranil Sen",
//     message: "Start learning from scratch",
//     time: "09:45 am",
//     avatar: "https://i.pravatar.cc/40?img=2",
//     unread: 0,
//   },
//   {
//     id: "675a1b2c3d4e5f6g7h8i9j0m",
//     name: "Anonymous",
//     message: "Yes, you can do it easily",
//     time: "Yesterday",
//     avatar: "",
//     unread: 0,
//   },
// ];

// const MessagePage = () => {
//   const [selectedForChat, setSelectedForChat] = useState<any>(null);
  
//   const currentUserId = "675a1b2c3d4e5f6g7h8i9j0n"; // Replace with actual user ID from auth
  
//   const { socket, isConnected } = useSocket(currentUserId);

//   return (
//     <div className="h-[calc(100vh-154px)] bg-gray-100 p-4">
//       <div className="flex gap-4 h-full">
//         <ContactList
//           selectedForChat={selectedForChat}
//           setSelectedForChat={setSelectedForChat}
//           contacts={chatContacts}
//           socket={socket}
//         />
//         <ChatWindow
//           selectedForChat={selectedForChat}
//           socket={socket}
//           currentUserId={currentUserId}
//         />
//       </div>
      
//       {/* Connection status indicator */}
//       {!isConnected && (
//         <div className="fixed bottom-4 right-4 bg-red-500 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 animate-pulse">
//           <div className="w-2 h-2 bg-white rounded-full" />
//           <span className="text-sm font-medium">Disconnected</span>
//         </div>
//       )}
      
//       {isConnected && (
//         <div className="fixed bottom-4 right-4 bg-green-500 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2">
//           <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
//           <span className="text-sm font-medium">Connected</span>
//         </div>
//       )}
//     </div>
//   );
// };

// export default MessagePage;
// ```

// ---

// ## **🎨 Visual Features **

// ✅ ** Animated green pulse ** for online users  
// ✅ ** Gray dot ** for offline users  
// ✅ ** Yellow dot ** for away status  
// ✅ ** Last seen timestamp ** (e.g., "5m ago", "2h ago")  
// ✅ ** Real - time status updates ** across all components  
// ✅ ** Typing indicator ** with animated dots  
// ✅ ** Online users sorted first ** in contact list  
// ✅ ** Status in header ** with smooth transitions  
// ✅ ** Connection indicator ** (bottom - right corner)

// ---

// ## **📱 Responsive Design **

//   All components are mobile - friendly with Tailwind CSS classes.The status indicators scale appropriately on different screen sizes.

// ---

// ## **🚀 Testing **

//   1. Open app in ** two browser windows **
//     2. Log in as ** different users **
//       3. Watch the ** green dots appear ** when users come online
// 4. ** Refresh one window ** - status should update in the other
// 5. ** Close one window ** - offline status + last seen time should appear

// Would you like me to add more features like ** away status detection ** (inactive for 5 minutes) or ** custom status messages **?

// Add away/idle status detection when user is inactive for 5 minutes and typing indicator when user is composing a message
// Create a complete chat message component with read receipts, delivery status, message reactions (emoji), and delete/edit functionality
// Build a user list sidebar component showing all online users with their status, last seen time, and unread message counts
// Add push notifications for new messages when tab is not focused and sound alerts with enable/disable toggle