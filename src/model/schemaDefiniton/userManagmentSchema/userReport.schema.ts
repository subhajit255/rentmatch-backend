import { Schema } from "mongoose";

const userReportSchema = new Schema(
	{
		reported_by: {
			type: Schema.Types.ObjectId,
			ref: "members",
			required: true
		},
		reported_user: {
			type: Schema.Types.ObjectId,
			ref: "members",
			required: true
		},
		reason: {
			type: String,
			required: true,
			trim: true
		},
		details: {
			type: String,
			default: "",
			trim: true
		},
		status: {
			type: String,
			enum: ["PENDING", "WARNED", "DISMISSED"],
			default: "PENDING"
		},
		admin_note: {
			type: String,
			default: "",
			trim: true
		},
		warning_message: {
			type: String,
			default: "",
			trim: true
		},
		reviewed_by: {
			type: Schema.Types.ObjectId,
			ref: "group_owners",
			default: null
		},
		reviewed_at: {
			type: Date,
			default: null
		}
	},
	{
		timestamps: true
	}
);

export default userReportSchema;
