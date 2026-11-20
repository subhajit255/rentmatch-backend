import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { IPropertyType } from "../../../../@types/interfaces/propertyType.interface";
import { GENERAL_SCHEMA_OPTIONS } from "../../../../constants/model/schemaOption";

const propertyTypeSchema: Schema<IPropertyType> = new Schema<IPropertyType>({
	name: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		min: [0, "Wallet Widthdrawal Limit must be a positive number"] // Added minimum validation
	},
	slug: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	description: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	img: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	is_active: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: true
	},
	is_deleted: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: false
	}
}, {
	...GENERAL_SCHEMA_OPTIONS,
	toJSON: { virtuals: true },
	toObject: { virtuals: true }
}
);
export default propertyTypeSchema;
