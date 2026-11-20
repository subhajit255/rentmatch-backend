import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { STATUS } from "../../../constants/status/status";
import { ISaveProperty } from "../../../@types/interfaces/saveProperty.interface";
import { ISavePost } from "../../../@types/interfaces/savePost.interface";

const savePostSchema: Schema<ISavePost> = new Schema<ISavePost>({
	user_object_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: 'members'
	},
	post_object_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: 'property_posts'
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

export default savePostSchema;
