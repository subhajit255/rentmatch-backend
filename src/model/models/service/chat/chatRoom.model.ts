import { model } from "mongoose";
import { IChatRoom } from "../../../../@types/interfaces/chatRoom.interface";
import chatRoomSchema from "../../../schemaDefiniton/service/chat/chatRoom.schema";

const ChatRoomModel = model<IChatRoom>("chat_rooms", chatRoomSchema);

export default ChatRoomModel;
