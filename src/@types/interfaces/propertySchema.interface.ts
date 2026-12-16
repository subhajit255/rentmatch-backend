import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";
import { Types } from "mongoose";

export interface Image {
	is_featured: boolean;
	url: string;
	name: string | null;
}

export interface Video {
	url: string;
	name: string | null;
}

export interface FloorPlan {
	url: string;
	name: string | null;
}

export interface Documents {
	images: Image[];
	videos: Video[];
	floor_plans: FloorPlan[];
}

export interface AdditionalInformation {
	pet_allowed: boolean;
	description: string | null;
	energy_rating: number;
}

export interface Outdoor {
	features: string[];
	outdoor_entertaining_area: string[];
	balcony: boolean;
	deck: boolean;
	courtyard: boolean;
	garden: boolean;
	yard: boolean;
}

// export interface Interior {
// 	heating_and_cooling: string;
// 	kitchen_appliances: string;
// 	laundry_features: string;
// 	heating_or_cooling_types: ('Air conditioning' | 'Fans' | 'Ducted Heating')[];
// 	kitchen_appliance_types: ('Dishwasher' | 'Oven' | 'Stove' | 'Pantry')[];
// 	laundry_facility_types: ('In-unit' | 'Shared' | 'Dryer' | 'Washer')[];
// }

export interface Interior {
	living_spaces: (
		| "Open Plan Living"
		| "Separate Living Room"
		| "Separate Dining Room"
		| "Tiled Living Areas"
		| "Carpeted Living Areas"
		| "Timber / Floorboards"
		| "High Ceilings"
		| "Natural Light / Bright Interior"
	)[];

	climate_and_comfort: (
		| "Air Conditioning (Split System)"
		| "Ducted Air Conditioning"
		| "Heating"
		| "Ceiling Fans"
		| "Double Glazed Windows"
		| "Insulated Walls / Ceiling"
	)[];

	kitchen_features: (
		| "Modern Kitchen"
		| "Stone Benchtops"
		| "Gas Cooktop"
		| "Electric Cooktop"
		| "Oven"
		| "Dishwasher"
		| "Island Bench"
		| "Walk-in Pantry"
		| "Soft-Close Cabinets"
	)[];

	bedroom_features: (
		| "Built-in Wardrobes"
		| "Walk-in Wardrobe"
		| "Ensuite Bathroom"
		| "Blackout Blinds / Curtains"
		| "Carpeted Bedrooms"
		| "Air Conditioning in Bedroom"
		| "Ceiling Fan in Bedroom"
	)[];

	bathroom_features: (
		| "Bathtub"
		| "Shower (Separate)"
		| "Combined Bath & Shower"
		| "Ensuite"
		| "Double Vanity"
		| "Modern Bathroom"
		| "Good Water Pressure"
	)[];

	laundry: (
		| "Internal Laundry"
		| "Laundry Room"
		| "Laundry in Garage"
		| "Dryer Included"
		| "Washing Machine Included"
		| "Laundry Storage"
	)[];

	storage: ("Linen Closet" | "Built-in Storage" | "Under-Stair Storage" | "Storage Room")[];

	security_and_access: ("Security Screens" | "Keyless Entry" | "Smart Lock" | "Video Intercom")[];

	finishes_and_extras: (
		| "Freshly Painted"
		| "Recently Renovated"
		| "New Carpet"
		| "Timber Flooring"
		| "Blinds Installed"
		| "Curtains Installed"
		| "LED Lighting"
	)[];

	tech_and_connectivity: (
		"NBN Connected" | "Fibre to the Premises (FTTP)" | "Good Mobile Reception" | "Smart Home Features"
	)[];
}

export interface Features {
	no_of_bedrooms: number;
	no_of_bathrooms: number;
	parking: string;
	no_of_garage: number;
	property_features_lease_terms: string;
	land_size: string;
	floor_area: string;
}

export interface RentDetails {
	weekly_rent_price: number | null;
	monthly_rent_price: number | null;
	bond_or_security_deposit: number | null;
	available_from: Date | null;
	rent_details_lease_terms: string | null;
}

export interface Accessibility {
	is_disability_friendly: boolean;
	features: string[];
	narrowest_doorway_mm?: number | string | null;
	confirmation_method?: "OWNER_STATEMENT" | "PHOTOS_ADDED" | "INSPECTED_BY_AGENCY" | null;
}

export interface BasicDetails {
	listing_headline?: string | null;
	property_no: string | null;
	property_name: string;
	property_type_id: Types.ObjectId | null;
	is_available_for_rent: boolean;
	suburb?: string;
	subrup: string;
	state: string;
	postcode: string;
	country: string | null;
	latitude: string | null;
	longitude: string | null;
	full_address: string;
	address_visibility?: "SUBURB_ONLY" | "FULL_ADDRESS";
}
export interface propertyOwner {
	first_name: string | null;
	middle_name: string | null;
	last_name: string | null;
	phone_number: string | null;
	email: string | null;
	full_address: string | null;
}

export interface PropertyDetails {
	basic: BasicDetails;
	rent_details: RentDetails;
	features: Features;
	accessibility?: Accessibility;
	interior: Interior;
	outdoor: Outdoor;
	additional_information: AdditionalInformation;
	documents: Documents;
}

export interface IPropertySchema extends ICreated {
	property_id: string | null;
	is_complete: boolean;
	current_step?: number;
	completed_steps?: number[];
	total_steps?: number;
	completed_step_count?: number;
	owner_authority_confirmed?: boolean;
	status?: "SUBMITTED" | "APPROVED" | "REJECTED" | "IN_PROGRESS" | "DRAFT" | null;
	rejection_reason?: string | null;
	is_available_for_rent: boolean;
	is_active: boolean;
	is_cms_featured: boolean;
	property_owner: propertyOwner;
	property_details: PropertyDetails;
	created_by: Types.ObjectId | null;
	is_send_request: boolean;
	is_wishlist: boolean;
}

export interface IProperty extends IPropertySchema, IObjectId {}
