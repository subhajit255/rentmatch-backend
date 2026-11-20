import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IPropertyPostSchema extends ICreated {
	subject: string | null;
	about_post: string | null;
	property_type_object_id: string;
	move_in_requirements: string | null;
	location: string | null;
	rentalCityPreference: string | null;
	rentalStatePreference: string | null;
	start_price: string | null;
	end_price: string | null;
	start_size: string | null;
	end_size: string | null;
	garages: number;
	latitude: number;
	longitude: number;
	bathrooms: number;
	bedrooms: number;
	balcony: number;
	amenities: Array<string | null>;
	about_you: string | null;
	employment_status: string | null;
	pets: string | null;
	smoking_preference: string | null;
	status: string;
	created_by: string | null;
	created_date: Date | null;
	is_active?: boolean;
}

export interface IPropertyPost extends IPropertyPostSchema, IObjectId {}
