import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IPropertyPostSchema extends ICreated {
	subject: string | null;
	about_post: string | null;
	property_type_object_id?: string | null;
	lease_term?: string | null;
	move_in_requirements: string | null;
	move_in_from?: string | null;
	move_in_by?: string | null;
	move_in_flexibility?: string | null;
	location: string | null;
	preferred_suburbs?: Array<string>;
	search_radius_km?: number;
	rentalCityPreference: string | null;
	rentalStatePreference: string | null;
	start_price: string | number | null;
	end_price: string | number | null;
	start_size: string | number | null;
	end_size: string | number | null;
	garages?: number;
	latitude: number | string | null;
	longitude: number | string | null;
	bathrooms?: number;
	bedrooms?: number;
	balcony?: number;
	adults?: number;
	children?: number;
	amenities: Array<string | null>;
	about_you: string | null;
	employment_status: string | null;
	pets: string | null;
	smoking_preference: string | null;
	furnishing?: string | null;
	home_needs?: Record<string, string>;
	requires_disability_friendly_home?: boolean;
	accessibility_needs?: Record<string, string>;
	share_accessibility_consent?: boolean;
	privacy_consent?: boolean;
	status: string;
	created_by: string | null;
	created_date: Date | null;
	last_activity_at?: Date | null;
	closed_at?: Date | null;
	is_active?: boolean;
}

export interface IPropertyPost extends IPropertyPostSchema, IObjectId {}
