import { Schema, Types } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { GENERAL_SCHEMA_OPTIONS } from "../../../../constants/model/schemaOption";
import { IChatRoom } from "../../../../@types/interfaces/chatRoom.interface";

const chatRoomSchema: Schema<IChatRoom> = new Schema<IChatRoom>({
	roomId: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
	},
	sender: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
		ref: "members"
	},
	receiver: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
		ref: "members"
	},
	content: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
	},
	messageType: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: ["text", "image", "file", "audio", "video"],
		default: "text"
	},
	fileUrl: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
	},
	read: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: false
	},
	readAt: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
	},

	deletedAt: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
	},
	deletedBy: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
		ref: "members"
	},
	reactions: [{
		userId: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
			ref: "members"
		},
		emoji: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		},
		createdAt: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
			default: Date.now
		}
	}],
	repliedTo: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
		ref: "messages"
	}
}, {
	...GENERAL_SCHEMA_OPTIONS,
	toJSON: { virtuals: true },
	toObject: { virtuals: true }
});

export default chatRoomSchema;
