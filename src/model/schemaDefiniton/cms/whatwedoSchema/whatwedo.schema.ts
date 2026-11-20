import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { IWWD } from "../../../../@types/interfaces/cms.interface";

const whatwedoSchema = new Schema<IWWD>({
	// title: {
	// 	...SCHEMA_DEFINITION_PROPERTY.requiredString
	// },
	// description: {
	// 	...SCHEMA_DEFINITION_PROPERTY.requiredString
	// },

	section_type: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: ["LEFT", "RIGHT"],
		default: "LEFT"
	},
	section_no: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber
	},
	question: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	ans: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	subInfo: [{
		title: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		desc: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		icon: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		}
	}],
	status: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		enum: ["ACTIVE", "inactive", "pending", "cancelled"],
		default: "ACTIVE"
	}
});
export default whatwedoSchema;