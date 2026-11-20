import { Schema } from "mongoose";
import { INotification } from "../../../../@types/interfaces/notification.interface";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { NOTIFICATION_STATUS } from "../../../../constants/status/status";
import { GENERAL_SCHEMA_OPTIONS } from "../../../../constants/model/schemaOption";
import { ROLES } from "../../../../constants/roles/roles";

const notificationSchema: Schema<INotification> = new Schema<INotification>({
	title: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		min: [0, "Wallet Widthdrawal Limit must be a positive number"], // Added minimum validation
	},
	message: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		min: [0, "Wallet Widthdrawal Limit must be a positive number"], // Added minimum validation
	},
	status: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: [NOTIFICATION_STATUS.read, NOTIFICATION_STATUS.unread, NOTIFICATION_STATUS.all],
		default: NOTIFICATION_STATUS.unread // Default value set to unread
	},
	member_id: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
		ref: "members"
	},
	group_owner_id: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
		ref: "group_owners"
	},
	receiver_role: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: [ROLES.member, ROLES.landlord, ROLES.tenant, ROLES.guest, ROLES.property_manager, ROLES.admin, ROLES.super_admin],
		default: ROLES.super_admin
	},
	sender_role: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: [ROLES.member, ROLES.landlord, ROLES.tenant, ROLES.guest, ROLES.property_manager, ROLES.admin, ROLES.super_admin],
		default: ROLES.super_admin
	},
	receiver_id: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
		ref: "members"
	},
	sender_id: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
		ref: "members"
	},
}, {
	...GENERAL_SCHEMA_OPTIONS,
	toJSON: { virtuals: true },
	toObject: { virtuals: true }
});

export default notificationSchema;

