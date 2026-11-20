import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { IMemberSubscription } from "../../../@types/interfaces/memberSubscription.interface";
import { SUBSCRIPTION_STATUS } from "../../../constants/status/status";

const memberSubscriptionSchema: Schema<IMemberSubscription> = new Schema<IMemberSubscription>({
	member_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: "member"
	},
	subscription_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: "subscriptions"
	},
	price: {
		...SCHEMA_DEFINITION_PROPERTY.requiredNumber,
		min: [0, "Price must be a positive number"] // Added minimum validation
	},
	start_date: {
		...SCHEMA_DEFINITION_PROPERTY.requiredDate,
		default: Date.now
	},
	end_date: {
		...SCHEMA_DEFINITION_PROPERTY.requiredDate,
		default: Date.now
	},
	features: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray
	},
	discription: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	status: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: [
			SUBSCRIPTION_STATUS.approved,
			SUBSCRIPTION_STATUS.cancelled,
			SUBSCRIPTION_STATUS.pending,
			SUBSCRIPTION_STATUS.rejected
		],
		default: SUBSCRIPTION_STATUS.pending
	}
});

export default memberSubscriptionSchema;
