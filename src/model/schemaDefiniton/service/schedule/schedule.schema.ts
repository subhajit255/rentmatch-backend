import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { GENERAL_SCHEMA_OPTIONS } from "../../../../constants/model/schemaOption";
import { ISchedule } from "../../../../@types/interfaces/schedule.interface";
import { REQUEST_STATUS, STATUS } from "../../../../constants/status/status";

const scheduleSchema: Schema<ISchedule> = new Schema<ISchedule>({
	visitor_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: 'members'
	},
	receiver_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: 'members'
	},
	created_by: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: 'members'
	},
	property_object_id: {
		...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
		ref: 'properties'
	},
	date: {
		...SCHEMA_DEFINITION_PROPERTY.requiredDate
	},
	time: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	status: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		enum: [REQUEST_STATUS.pending, REQUEST_STATUS.accepted, REQUEST_STATUS.rejected, REQUEST_STATUS.cancelled],
		default: STATUS.pending
	},
	reasons: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	// note from the visitor when requesting the visit (field name matches the clients' payload)
	discription: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullString
	},
	is_visitor_visited: {
		...SCHEMA_DEFINITION_PROPERTY.optionalBoolean
	},
	visited_at: {
		...SCHEMA_DEFINITION_PROPERTY.optionalNullDate
	},
	reschedule: [{
		previous_date: {
			...SCHEMA_DEFINITION_PROPERTY.requiredDate
		},
		date: {
			...SCHEMA_DEFINITION_PROPERTY.requiredDate
		},
		time: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		reason: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString
		},
		rescheduled_at: {
			type: Date,
			default: Date.now
		}
	}],

}, {
	...GENERAL_SCHEMA_OPTIONS,
	toJSON: { virtuals: true },
	toObject: { virtuals: true }
}
);

export default scheduleSchema;
