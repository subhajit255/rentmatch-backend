import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { IProperty } from "../../../@types/interfaces/propertySchema.interface";
import { GENERAL_SCHEMA_OPTIONS } from "../../../constants/model/schemaOption";
import { PATES_STATUS, PROPERTY_LIFECYCLE_STATUS, STATUS } from "../../../constants/status/status";
const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema({
	is_featured: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: false
	},
	url: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	name: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	status: {
		// Added to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: true
	}
});

const videoSchema = new mongoose.Schema({
	url: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	name: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	status: {
		// Added to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: true
	}
});

const floorPlanSchema = new mongoose.Schema({
	url: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	name: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	status: {
		// Added to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: true
	}
});

const documentsSchema = new mongoose.Schema({
	images: [imageSchema],
	videos: [videoSchema],
	floor_plans: [floorPlanSchema] // Fixed typo from 'flor_plan'
});

const additionalInformationSchema = new mongoose.Schema({
	pets: {
		// Changed from 'pets' to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: [PATES_STATUS.allowed, PATES_STATUS.case_by_case, PATES_STATUS.not_allowed],
		default: PATES_STATUS.case_by_case
	},
	description: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	energy_rating: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
		min: [0, "Energy rating must be at least 0"],
		max: [5, "Energy rating cannot exceed 5"]
	}
});

const outdoorSchema = new mongoose.Schema({
	features: {
		// Added to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray
	},
	outdoor_entering_area: {
		// Fixed field name from 'outdoor_entering_area'
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray
	},
	// Keeping your detailed outdoor features as well
	balcony: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: false
	},
	deck: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: false
	},
	courtyard: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: false
	},
	garden: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: false
	},
	yard: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: false
	}
});

// const interiorSchema = new mongoose.Schema({
// 	heating_and_cooling: { // Changed field name to match previous structure
// 		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
// 		trim: true,
// 		maxlength: [50, "Heating and Cooling cannot be more than 50 characters"]
// 	},
// 	kitchen_appliances: { // Changed field name to match previous structure
// 		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
// 		trim: true,
// 		maxlength: [50, "Kitchen Appliances cannot be more than 50 characters"]
// 	},
// 	laundry_features: { // Changed field name to match previous structure
// 		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
// 		trim: true,
// 		maxlength: [50, "Laundry Features cannot be more than 50 characters"]
// 	}
// });

const interiorSchema = new mongoose.Schema({
	living_spaces: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
		trim: true,
		maxlength: [100, "Living space features cannot be more than 100 characters"]
	},
	climate_and_comfort: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
		trim: true,
		maxlength: [100, "Climate features cannot be more than 100 characters"]
	},
	kitchen_features: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
		trim: true,
		maxlength: [100, "Kitchen features cannot be more than 100 characters"]
	},
	bedroom_features: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
		trim: true,
		maxlength: [100, "Bedroom features cannot be more than 100 characters"]
	},
	bathroom_features: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
		trim: true,
		maxlength: [100, "Bathroom features cannot be more than 100 characters"]
	},
	laundry: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
		trim: true,
		maxlength: [100, "Laundry features cannot be more than 100 characters"]
	},
	storage: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
		trim: true,
		maxlength: [100, "Storage features cannot be more than 100 characters"]
	},
	security_and_access: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
		trim: true,
		maxlength: [100, "Security features cannot be more than 100 characters"]
	},
	finishes_and_extras: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
		trim: true,
		maxlength: [100, "Finish features cannot be more than 100 characters"]
	},
	tech_and_connectivity: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
		trim: true,
		maxlength: [100, "Tech features cannot be more than 100 characters"]
	}
});

const featuresSchema = new mongoose.Schema({
	no_of_bedrooms: {
		// Changed field name to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		min: [0, "No of Bedrooms cannot be negative"]
	},
	no_of_bathrooms: {
		// Changed field name to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		min: [0, "No of Bathrooms cannot be negative"]
	},
	parking: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	no_of_garage: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		min: [0, "No of Garages cannot be negative"]
	},
	land_size: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString, // Changed to string to match previous structure
		trim: true,
		maxlength: [50, "Land Size cannot be more than 50 characters"]
	},
	floor_area: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString, // Changed to string to match previous structure
		trim: true,
		maxlength: [50, "Floor Area cannot be more than 50 characters"]
	}
});

const rentDetailsSchema = new mongoose.Schema({
	weekly_rent_price: {
		// Changed field name to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		min: [0, "Weekly Rent Price cannot be negative"]
	},
	monthly_rent_price: {
		// Added to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
		min: [0, "Monthly Rent Price cannot be negative"]
	},
	bond_or_security_deposit: {
		// Changed field name to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
		min: [0, "Bond or Security Deposit cannot be negative"]
	},
	available_from: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	rent_details_lease_terms: {
		// Added to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		trim: true,
		maxlength: [100, "Lease Terms cannot be more than 100 characters"]
	}
});

const propertyOwnerSchema = new mongoose.Schema({
	first_name: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	middle_name: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	last_name: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	phone_number: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	email: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	full_address: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	}
});
const basicDetailsSchema = new mongoose.Schema({
	listing_headline: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		trim: true,
		maxlength: [160, "Listing headline cannot be more than 160 characters"]
	},
	property_no: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		maxlength: [50, "Property No cannot be more than 50 characters"]
	},
	property_name: {
		// Changed from 'property_name' to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		trim: true,
		maxlength: [100, "Name cannot be more than 100 characters"]
	},
	property_type_id: {
		// Changed from 'property_type' to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: "property_types"
	},
	is_available_for_rent: {
		// Changed from 'available_for_rent' to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: false
	},
	subrup: {
		// Changed from 'subrup' and removed enum to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		trim: true,
		maxlength: [100, "Suburb cannot be more than 100 characters"]
	},
	state: {
		// Changed from 'State' to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		trim: true,
		maxlength: [100, "State cannot be more than 100 characters"]
	},
	year_built: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullDate
	},
	pincode: {
		// Changed from 'pincode' to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		trim: true,
		maxlength: [100, "Postcode cannot be more than 100 characters"]
	},
	country: {
		// Added to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		trim: true,
		maxlength: [100, "Country cannot be more than 100 characters"]
	},
	latitude: {
		// Added to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		maxlength: [100, "Latitude cannot be more than 100 characters"]
	},
	longitude: {
		// Added to match previous structure
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		maxlength: [100, "Longitude cannot be more than 100 characters"]
	},
	full_address: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString
		// maxlength: [100, "Full Address cannot be more than 100 characters"]
	},
	address_visibility: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: ["SUBURB_ONLY", "FULL_ADDRESS"],
		default: "SUBURB_ONLY"
	}
});

const accessibilitySchema = new mongoose.Schema({
	is_disability_friendly: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: false
	},
	features: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray
	},
	narrowest_doorway_mm: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		trim: true
	},
	confirmation_method: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: ["OWNER_STATEMENT", "PHOTOS_ADDED", "INSPECTED_BY_AGENCY", null],
		default: null
	}
});

const nearbyAmenitiesSchema = new mongoose.Schema({
	key: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	value: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	}
});

const propertyDetailsSchema = new mongoose.Schema({
	basic: basicDetailsSchema,
	rent_details: rentDetailsSchema,
	features: featuresSchema,
	accessibility: accessibilitySchema,
	interior: interiorSchema,
	outdoor: outdoorSchema,
	additional_information: additionalInformationSchema,
	documents: documentsSchema,
	amenities_features: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray
	},
	nearby_amenities: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullArray
	}
});

const propertySchema: Schema<IProperty> = new Schema<IProperty>(
	{
		property_id: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		is_complete: {
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},
		current_step: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
			default: 1,
			min: 1,
			max: 7
		},
		completed_steps: {
			type: [Number],
			default: []
		},
		total_steps: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
			default: 7
		},
		completed_step_count: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
			default: 0
		},
		owner_authority_confirmed: {
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},
		status: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			enum: [
				PROPERTY_LIFECYCLE_STATUS.submitted,
				PROPERTY_LIFECYCLE_STATUS.approved,
				PROPERTY_LIFECYCLE_STATUS.rejected,
				PROPERTY_LIFECYCLE_STATUS.in_progress,
				PROPERTY_LIFECYCLE_STATUS.draft
			],
			default: PROPERTY_LIFECYCLE_STATUS.submitted
		},
		rejection_reason: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			default: null
		},
		is_active: {
			// Added to match previous structure
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: true
		},
		created_by: {
			// Added to match previous structure
			...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
			ref: "members"
		},
		is_send_request: {
			// Added to match previous structure
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},
		is_wishlist: {
			// Added to match previous structure
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},
		is_cms_featured: {
			// Added to match previous structure
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},
		property_owner: propertyOwnerSchema,
		property_details: propertyDetailsSchema
	},
	{
		...GENERAL_SCHEMA_OPTIONS,
		toJSON: { virtuals: true },
		toObject: { virtuals: true }
	}
);

export default propertySchema;
