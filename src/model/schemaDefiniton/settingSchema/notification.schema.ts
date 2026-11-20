import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { ISetting } from "../../../@types/interfaces/setting.interface";
import { INotification } from "../../../@types/interfaces/notification.interface";
import { ROLES } from "../../../constants/roles/roles";
import { NOTIFICATIONSTATUS } from "../../../constants/activityLog/activityLog";

const notificationSchema: Schema<INotification> = new Schema<INotification>({
	title: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		min: [0, "Wallet Widthdrawal Limit must be a positive number"] // Added minimum validation
	},
	message: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		min: [0, "Wallet Widthdrawal Limit must be a positive number"] // Added minimum validation
	},
	created_at: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		min: [0, "Wallet Widthdrawal Limit must be a positive number"] // Added minimum validation
	},
	status: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: [NOTIFICATIONSTATUS.read, NOTIFICATIONSTATUS.unread, NOTIFICATIONSTATUS.all],
		default: NOTIFICATIONSTATUS.unread // Default value set to unread
	},
	member_id: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		ref: "members"
	},
	created_by: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		ref: "members"
	},
	group_owner_id: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		ref: "group_owners"
	},
	user_id: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		ref: "members"
	}
});

export default notificationSchema;
