import { Schema } from "mongoose";
import { GENERAL_SCHEMA_OPTIONS } from "../../../constants/model/schemaOption";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { IUserPreference } from "../../../@types/interfaces/userPreference.interface";

const accessibilitySchema = new Schema(
	{
		essential_features: {
			type: [String],
			default: []
		},
		preferred_features: {
			type: [String],
			default: []
		}
	},
	{ _id: false }
);

const userPreferenceSchema: Schema<IUserPreference> = new Schema<IUserPreference>(
	{
		user_id: {
			...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
			ref: "members",
			index: true
		},
		suburb: {
			...SCHEMA_DEFINITION_PROPERTY.requiredString,
			trim: true
		},
		suburbs: {
			type: [String],
			default: []
		},
		state: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			trim: true
		},
		postcode: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			trim: true
		},
		lat: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber
		},
		lng: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber
		},
		max_radius_km: {
			type: Number,
			default: 10
		},
		weekly_budget: {
			...SCHEMA_DEFINITION_PROPERTY.requiredNumber,
			min: [0, "Weekly budget cannot be negative"]
		},
		min_budget: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber
		},
		max_budget: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber
		},
		is_budget_flexible: {
			type: Boolean,
			default: false
		},
		bedrooms: {
			...SCHEMA_DEFINITION_PROPERTY.requiredNumber,
			min: [0, "Bedrooms cannot be negative"]
		},
		bathrooms: {
			...SCHEMA_DEFINITION_PROPERTY.requiredNumber,
			min: [0, "Bathrooms cannot be negative"]
		},
		property_type: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			trim: true
		},
		property_types: {
			type: [String],
			default: []
		},
		property_type_id: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
			ref: "property_types"
		},
		is_having_pets: {
			type: Boolean,
			default: false
		},
		pet_types: {
			type: [String],
			default: []
		},
		parking: {
			type: Boolean,
			default: false
		},
		parking_spaces: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber
		},
		move_in_timing: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullDate
		},
		move_in_latest: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullDate
		},
		accessibility: {
			type: accessibilitySchema,
			default: () => ({ essential_features: [], preferred_features: [] })
		},
		amenities: {
			type: [String],
			default: []
		},
		is_active: {
			...SCHEMA_DEFINITION_PROPERTY.requiredBoolean,
			default: true
		}
	},
	{
		...GENERAL_SCHEMA_OPTIONS,
		toJSON: { virtuals: true },
		toObject: { virtuals: true }
	}
);

export default userPreferenceSchema;
