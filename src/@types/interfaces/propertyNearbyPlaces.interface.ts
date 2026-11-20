import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IPropertyNearbyPlaceSchema extends ICreated {
	name: string | null;
	slug: string | null;
	description: string | null;
	is_active: boolean;
}

export interface IPropertyNearbyPlace extends IPropertyNearbyPlaceSchema, IObjectId { }
