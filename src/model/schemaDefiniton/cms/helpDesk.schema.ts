import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { IHD } from "../../../@types/interfaces/cms.interface";

const helpDeskSchema = new Schema<IHD>({
	support_type: {
		...SCHEMA_DEFINITION_PROPERTY.requiredString,
		// enum[]
	},
	issue: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	member: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: "members"
	}
})
export default helpDeskSchema;