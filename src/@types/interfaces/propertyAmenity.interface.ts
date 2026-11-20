import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IPropertyMasterSchema extends ICreated {
	type: string;
	data: IPropertyAmenitieSchema[];
}

export interface IPropertyAmenitieSchema extends ICreated {
	name: string | null;
	slug: string | null;
	description: string | null;
	is_active: boolean;
}

export interface IPropertyMaster extends IPropertyMasterSchema, IObjectId { }
export interface IPropertyAmenitie extends IPropertyAmenitieSchema, IObjectId { }
