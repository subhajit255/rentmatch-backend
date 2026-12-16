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
			...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
			ref: "property_types"
		},
		lease_term: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			default: "12 months"
		},
		move_in_requirements: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		move_in_from: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		move_in_by: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		move_in_flexibility: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			default: "A little flexible"
		},
		location: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		preferred_suburbs: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
			default: []
		},
		search_radius_km: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
			default: 5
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
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
			default: 0
		},
		bathrooms: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
			default: 0
		},
		bedrooms: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
			default: 0
		},
		balcony: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
			default: 0
		},
		adults: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
			default: 1
		},
		children: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
			default: 0
		},
		amenities: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullArray
		},

		about_you: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString },

		employment_status: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString },

		pets: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString },

		smoking_preference: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString },

		furnishing: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString, default: "Unfurnished" },

		home_needs: {
			type: Schema.Types.Mixed,
			default: {}
		},

		requires_disability_friendly_home: {
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},

		accessibility_needs: {
			type: Schema.Types.Mixed,
			default: {}
		},

		share_accessibility_consent: {
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},

		privacy_consent: {
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},

		created_by: {
			...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
			ref: "members"
		},
		created_date: {
			...SCHEMA_DEFINITION_PROPERTY.requiredDate,
			default: Date.now
		},
		last_activity_at: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
			default: Date.now
		},
		closed_at: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
			default: null
		},
		status: {
			...SCHEMA_DEFINITION_PROPERTY.requiredString,
			enum: [STATUS.active, STATUS.inactive, STATUS.pending, STATUS.cancelled, STATUS.closed, "DRAFT"],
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
