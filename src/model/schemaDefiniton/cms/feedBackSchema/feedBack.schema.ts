import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { IFB } from "../../../../@types/interfaces/cms.interface";

const feedBackSchema: Schema<IFB> = new Schema<IFB>({
	rating: {
		...SCHEMA_DEFINITION_PROPERTY.requiredNumber
	},
	role: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	subject: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString
	},
	commend: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString
	},
	member_id: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
		ref: "members"
	},
	is_active: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		default: false
	}
})

export default feedBackSchema;