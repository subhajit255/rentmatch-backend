import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { ISupportSeedBack } from "../../../../@types/interfaces/supportSeedBack.interface";
import mongoose from "mongoose";
import { GENERAL_SCHEMA_OPTIONS } from "../../../../constants/model/schemaOption";


const IssueActionSchema = new mongoose.Schema({
	action_type: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		enum: ["comment", "status_change", "internal_note"],
		default: "comment",
	},
	actor_role: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		enum: ["customer", "admin", "system"],
		default: "customer",
	},
	message: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
	},
	status: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		enum: ["open", "in-progress", "resolved", "closed"],
		default: "open"
	},
	timestamp: {
		...SCHEMA_DEFINITION_PROPERTY.requiredDate,
		default: Date.now
	},
	attachments: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
}, {
	...GENERAL_SCHEMA_OPTIONS,
	toJSON: { virtuals: true },
	toObject: { virtuals: true },
});

const supportSeedBackSchema: Schema<ISupportSeedBack> = new Schema<ISupportSeedBack>({
	user_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: "members",
	},
	ticket_number: { ...SCHEMA_DEFINITION_PROPERTY.requiredString },
	support_type: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		enum: ["TECHNICAL", "BOOKING_SCHEDULING", "PAYMENT", "MISLEADING_REPORT"],
		default: "TECHNICAL",
	},
	status: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		enum: ["OPEN", "IN-PROGRESS", "RESOLVED", "CLOSED"],
		default: "OPEN",
	},
	priority: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		enum: ["LOW", "MEDIUM", "HIGH"],
		default: "MEDIUM",
	},
	issue_desc: { ...SCHEMA_DEFINITION_PROPERTY.requiredString },
	issue_actions: [IssueActionSchema],
}, {

	...GENERAL_SCHEMA_OPTIONS,
	toJSON: { virtuals: true },
	toObject: { virtuals: true },

});

export default supportSeedBackSchema;
