import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IPropertyViewSchema extends ICreated {
	user_object_id: string;
	property_object_id: string;
	status: string | null;
	is_active: boolean | null
}

export interface IPropertyView extends IPropertyViewSchema, IObjectId { }
