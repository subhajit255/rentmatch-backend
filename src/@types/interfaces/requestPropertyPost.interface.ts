import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IRequestPropertyPostSchema extends ICreated {
	requested_by: string;
	property_post_object_id: string;
	properties: string[];
	status: string;
	is_active?: boolean;
	details?: string
}

export interface IRequestPropertyPost extends IRequestPropertyPostSchema, IObjectId { }
