import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { IPropertyNearbyPlace } from "../../../../@types/interfaces/propertyNearbyPlaces.interface";

const propertyNearbyPlaceSchema: Schema<IPropertyNearbyPlace> = new Schema<IPropertyNearbyPlace>({
	name: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		minlength: [3, "Name must be at least 3 characters long"]
	},
	slug: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	description: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	is_active: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: true
	}
});

export default propertyNearbyPlaceSchema;
