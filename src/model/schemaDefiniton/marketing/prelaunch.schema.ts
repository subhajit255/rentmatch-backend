import { Schema } from "mongoose";
import { GENERAL_SCHEMA_OPTIONS } from "../../../constants/model/schemaOption";
import { IPrelaunchWaitlist } from "../../../@types/interfaces/marketing/prelaunch.interface";

export const PRELAUNCH_ROLES = ["renter", "landlord", "agent"] as const;
export const AUSTRALIAN_STATES = ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"] as const;
export const PRELAUNCH_STATUSES = ["registered", "invited", "converted", "unsubscribed"] as const;

const prelaunchWaitlistSchema: Schema<IPrelaunchWaitlist> = new Schema<IPrelaunchWaitlist>(
	{
		role: {
			type: String,
			enum: PRELAUNCH_ROLES,
			required: true,
			index: true
		},
		first_name: {
			type: String,
			required: true,
			trim: true
		},
		email: {
			type: String,
			required: true,
			trim: true,
			lowercase: true,
			unique: true,
			index: true
		},
		suburb: {
			type: String,
			required: true,
			trim: true
		},
		state: {
			type: String,
			enum: AUSTRALIAN_STATES,
			required: true,
			index: true
		},
		agreed_to_privacy: {
			type: Boolean,
			required: true
		},
		waitlist_position: {
			type: Number,
			required: true,
			index: true
		},
		source: {
			type: String,
			default: "prelaunch-landing-page",
			trim: true
		},
		status: {
			type: String,
			enum: PRELAUNCH_STATUSES,
			default: "registered",
			index: true
		}
	},
	{
		...GENERAL_SCHEMA_OPTIONS,
		toJSON: { virtuals: true },
		toObject: { virtuals: true }
	}
);

prelaunchWaitlistSchema.index({ createdAt: -1 });

export default prelaunchWaitlistSchema;
