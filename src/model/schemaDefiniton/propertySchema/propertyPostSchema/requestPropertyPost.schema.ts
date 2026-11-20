import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { IRequestPropertyPost } from "../../../../@types/interfaces/requestPropertyPost.interface";
import { PROPERTY_POST_STATUS, PROPERTY_STATUS, STATUS } from "../../../../constants/status/status";

const requestPropertyPostSchema: Schema<IRequestPropertyPost> = new Schema<IRequestPropertyPost>({
	requested_by: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: 'members'
	},
	property_post_object_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: 'property_posts'
	},
	// properties: {
	// 	...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
	// 	ref: 'properties'
	// },
	properties: [{
		property_object_id: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
			ref: 'properties'
		}
	}],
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
});

export default requestPropertyPostSchema;
