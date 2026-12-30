import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { GENERAL_SCHEMA_OPTIONS } from "../../../constants/model/schemaOption";
import { IDeviceToken } from "../../../@types/interfaces/deviceToken.interface";

const deviceTokenSchema: Schema<IDeviceToken> = new Schema<IDeviceToken>(
	{
		user_id: {
			...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
			refPath: "user_model",
			index: true
		},
		user_model: {
			type: String,
			enum: ["members", "group_owners"],
			default: "members",
			required: true
		},
		token: {
			...SCHEMA_DEFINITION_PROPERTY.requiredString,
			trim: true,
			unique: true
		},
		platform: {
			type: String,
			enum: ["web", "android", "ios"],
			required: true
		},
		device_id: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			trim: true
		},
		device_name: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			trim: true
		},
		is_active: {
			type: Boolean,
			default: true
		},
		last_used_at: {
			type: Date,
			default: Date.now
		}
	},
	{
		...GENERAL_SCHEMA_OPTIONS,
		toJSON: { virtuals: true },
		toObject: { virtuals: true }
	}
);

deviceTokenSchema.index({ user_id: 1, is_active: 1 });
deviceTokenSchema.index({ user_id: 1, device_id: 1 });

export default deviceTokenSchema;
