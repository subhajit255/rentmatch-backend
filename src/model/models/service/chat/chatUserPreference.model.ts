import { model } from "mongoose";
import { IChatUserPreference } from "../../../../@types/interfaces/chatUserPreference.interface";
import chatUserPreferenceSchema from "../../../schemaDefiniton/service/chat/chatUserPreference.schema";

const ChatUserPreferenceModel = model<IChatUserPreference>("chat_user_preferences", chatUserPreferenceSchema);

export default ChatUserPreferenceModel;
