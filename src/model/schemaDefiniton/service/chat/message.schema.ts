import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { IPropertyType } from "../../../../@types/interfaces/propertyType.interface";
import { GENERAL_SCHEMA_OPTIONS } from "../../../../constants/model/schemaOption";
import { IMessage } from "../../../../@types/interfaces/message.interface";

const messageSchema: Schema<IMessage> = new Schema<IMessage>({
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
	property_id: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
		ref: "properties"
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
}
);

export default messageSchema;

