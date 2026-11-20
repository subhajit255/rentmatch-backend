import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IPropertyTypeSchema extends ICreated {
	name: string;
	slug: string;
	description: string;
	img: string;
	is_active: boolean;
	is_deleted: boolean;
}

export interface IPropertyType extends IPropertyTypeSchema, IObjectId { }
