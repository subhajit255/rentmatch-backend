import { Schema } from "mongoose";
import { ISubscription } from "../../../@types/interfaces/subscription.interface";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { CYCLES_FOR_SUBSCRIPTION, SUBSCRIPTION_ROLE_TYPE } from "../../../constants/status/status";

const subscriptionSchema: Schema<ISubscription> = new Schema<ISubscription>({
	name: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		trim: true,
		maxlength: [50, "Name cannot be more than 50 characters"]
	},
	slug: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		trim: true,
		maxlength: [50, "Slug cannot be more than 50 characters"]
	},
	plan_type: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
	},
	role_type: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: [SUBSCRIPTION_ROLE_TYPE.property_manager, SUBSCRIPTION_ROLE_TYPE.landlord]
	},
	price: {
		...SCHEMA_DEFINITION_PROPERTY.requiredNumber,
		min: [0, "Price must be a positive number"] // Added minimum validation
	},
	cycles_for_subscription: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		enum: [CYCLES_FOR_SUBSCRIPTION.monthly, CYCLES_FOR_SUBSCRIPTION.yearly, CYCLES_FOR_SUBSCRIPTION.quarterly, CYCLES_FOR_SUBSCRIPTION.half_yearly, CYCLES_FOR_SUBSCRIPTION.fortnightly, CYCLES_FOR_SUBSCRIPTION.weekly],
	},
	description: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		trim: true,
		maxlength: [200, "Description cannot be more than 200 characters"] // Updated message
	},
	features: [{
		title: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		}
	}],
	is_active: {
		...SCHEMA_DEFINITION_PROPERTY.requiredBoolean,
		default: true
	},
	status: {
		...SCHEMA_DEFINITION_PROPERTY.requiredBoolean,
		default: true
	}
});

export default subscriptionSchema;
