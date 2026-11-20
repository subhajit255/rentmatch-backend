import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { STATUS } from "../../../constants/status/status";
import { IPropertyView } from "../../../@types/interfaces/propertyView.interface";

const propertyViewSchema: Schema<IPropertyView> = new Schema<IPropertyView>({
	user_object_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: 'members'
	},
	property_object_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		ref: 'properties'
	},
	status: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		enum: [STATUS.active, STATUS.inactive, STATUS.pending, STATUS.cancelled],
		default: STATUS.active,
	},
	is_active: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: true
	}
});

export default propertyViewSchema;
