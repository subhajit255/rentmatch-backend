import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { IFAQ } from "../../../../@types/interfaces/cms.interface";
import { ROLES } from "../../../../constants/roles/roles";

const faqSchema: Schema<IFAQ> = new Schema<IFAQ>({

	name: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		minlength: [3, "Name must be at least 3 characters long"]
	},
	description: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	is_active: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: true
	}
});

export default faqSchema;
