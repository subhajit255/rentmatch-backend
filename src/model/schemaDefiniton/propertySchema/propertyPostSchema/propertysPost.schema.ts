import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { IPropertyPost } from "../../../../@types/interfaces/propertyPost.interface";
import { STATUS } from "../../../../constants/status/status";
import { GENERAL_SCHEMA_OPTIONS } from "../../../../constants/model/schemaOption";

const propertysPostSchema: Schema<IPropertyPost> = new Schema<IPropertyPost>(
	{
		subject: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			min: [0, "Wallet Widthdrawal Limit must be a positive number"] // Added minimum validation
		},
		about_post: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		property_type_object_id: {
			...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
			ref: "property_types"
		},
		move_in_requirements: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		location: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		rentalCityPreference: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		rentalStatePreference: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		latitude: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		longitude: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},

		start_price: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber },
		end_price: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber },
		start_size: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber },
		end_size: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber },
		garages: {
			...SCHEMA_DEFINITION_PROPERTY.requiredNumber
		},
		bathrooms: {
			...SCHEMA_DEFINITION_PROPERTY.requiredNumber
		},
		bedrooms: {
			...SCHEMA_DEFINITION_PROPERTY.requiredNumber
		},
		balcony: {
			...SCHEMA_DEFINITION_PROPERTY.requiredNumber
		},
		amenities: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullArray
		},

		about_you: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString },

		employment_status: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString },

		pets: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString },

		smoking_preference: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString },

		created_by: {
			...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
			ref: "members"
		},
		created_date: {
			...SCHEMA_DEFINITION_PROPERTY.requiredDate,
			default: Date.now
		},
		status: {
			...SCHEMA_DEFINITION_PROPERTY.requiredString,
			enum: [STATUS.active, STATUS.inactive, STATUS.pending, STATUS.cancelled],
			default: STATUS.active
		},
		is_active: {
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: true
		}
	},
	{
		...GENERAL_SCHEMA_OPTIONS,
		toJSON: { virtuals: true },
		toObject: { virtuals: true }
	}
);
export default propertysPostSchema;
