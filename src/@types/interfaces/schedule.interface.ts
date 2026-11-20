import { SchemaDefinitionProperty, Types } from "mongoose";
import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";
export interface IScheduleSchema extends ICreated {
	visitor_id: string;
	created_by: string;
	receiver_id: string;
	property_object_id: string;
	date: string;
	time: string;
	status: string;
	reasons: string;
	discription?: string | null;
	is_visitor_visited?: boolean;
	visited_at?: Date;
	reschedule?: {
		previous_date: Date;
		date: Date;
		time: string;
		reason?: string;
		rescheduled_at?: Date;
	}[];
}
export interface ISchedule extends IScheduleSchema, IObjectId { }
