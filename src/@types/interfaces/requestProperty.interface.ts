import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IRequestPropertySchema extends ICreated {
	requested_by: string;
	property_object_id: string;
	status: string;
	is_active?: boolean;
	details?: string;
}

export interface IRequestProperty extends IRequestPropertySchema, IObjectId { }
