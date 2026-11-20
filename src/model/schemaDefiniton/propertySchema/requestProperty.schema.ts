import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { PROPERTY_POST_STATUS, PROPERTY_STATUS, STATUS } from "../../../constants/status/status";
import { IRequestProperty } from "../../../@types/interfaces/requestProperty.interface";
import { GENERAL_SCHEMA_OPTIONS } from "../../../constants/model/schemaOption";

const requestPropertySchema: Schema<IRequestProperty> = new Schema<IRequestProperty>({
	requested_by: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: 'members'
	},
	property_object_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: 'properties'
	},

	status: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		enum: [PROPERTY_STATUS.approved, PROPERTY_STATUS.rejected, PROPERTY_STATUS.pending, PROPERTY_STATUS.cancelled],
		default: PROPERTY_STATUS.pending,
	},
	is_active: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: true
	},
	details: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	}

}, {
	...GENERAL_SCHEMA_OPTIONS,
	toJSON: { virtuals: true },
	toObject: { virtuals: true }
}
);
export default requestPropertySchema;
