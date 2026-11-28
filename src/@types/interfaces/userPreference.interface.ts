import { Types } from "mongoose";
import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IAccessibilityPreferences {
	essential_features?: string[];
	preferred_features?: string[];
}

export interface IUserPreferenceSchema extends ICreated {
	user_id: Types.ObjectId;
	suburb: string;
	suburbs?: string[];
	state?: string | null;
	postcode?: string | null;
	lat?: number | null;
	lng?: number | null;
	max_radius_km?: number;
	weekly_budget: number;
	min_budget?: number | null;
	max_budget?: number | null;
	is_budget_flexible: boolean;
	bedrooms: number;
	bathrooms: number;
	property_type?: string | null;
	property_types?: string[];
	property_type_id?: Types.ObjectId | null;
	is_having_pets: boolean;
	pet_types?: string[];
	parking: boolean;
	parking_spaces?: number | null;
	move_in_timing?: Date | string | null;
	move_in_latest?: Date | string | null;
	accessibility?: IAccessibilityPreferences;
	amenities?: string[];
	is_active: boolean;
}

export interface IUserPreference extends IUserPreferenceSchema, IObjectId {}
