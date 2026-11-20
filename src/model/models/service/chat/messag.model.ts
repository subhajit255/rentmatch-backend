
import { model } from "mongoose";
import { IMessage } from "../../../../@types/interfaces/message.interface";
import messageSchema from "../../../schemaDefiniton/service/chat/message.schema";

const MessageModel = model<IMessage>("messages", messageSchema);

export default MessageModel;