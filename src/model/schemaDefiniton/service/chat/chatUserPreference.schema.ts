import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { GENERAL_SCHEMA_OPTIONS } from "../../../../constants/model/schemaOption";
import { IChatUserPreference } from "../../../../@types/interfaces/chatUserPreference.interface";

const chatUserPreferenceSchema: Schema<IChatUserPreference> = new Schema<IChatUserPreference>(
	{
		user_id: {
			...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
			ref: "members"
		},
		target_user_id: {
			...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
			ref: "members"
		},
		is_muted: {
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},
		muted_at: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
			default: null
		},
		is_blocked: {
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},
		blocked_at: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
			default: null
		}
	},
	{
		...GENERAL_SCHEMA_OPTIONS,
		toJSON: { virtuals: true },
		toObject: { virtuals: true }
	}
);

chatUserPreferenceSchema.index({ user_id: 1, target_user_id: 1 }, { unique: true });

export default chatUserPreferenceSchema;
