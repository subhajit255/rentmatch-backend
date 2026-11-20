import { SchemaDefinitionProperty, Types } from "mongoose";
import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";
import { employeeRole } from "../types/role/roles.types";
import { Gender } from "../types/gender/gender.types";
import e from "express";

export interface IMemberSchema extends ICreated {
	member_id: string | null;
	first_name: string | null;
	middle_name: string | null;
	last_name: string | null;
	email: string; // Primary Key
	otp: string | null;
	expiresAt: Date | null;
	otp_verified_at?: Date | null;
	user_name: string | null;
	password: string | null;
	date_of_birth: SchemaDefinitionProperty<Date | null>;
	gender: Gender | null;
	phone_number: number | null;
	phone_extension: number | null;
	role: employeeRole;
	company: string | null;
	address_line_1: string | null;
	address_line_2: string | null;
	city: string | null;
	state: string | null;
	zip: string | null;
	country: string | null;
	contact_label: string | null;
	member_status: string | null;
	is_verified: boolean;
	is_registered: boolean;
	is_subscribe: boolean;
	devices_token: string | null;
	profile_image: string | null;
	date: SchemaDefinitionProperty<Date>;
	last_login_date: SchemaDefinitionProperty<Date | null>;
	is_active: boolean;
	subscription: {
		super_admin_registration: {
			email: boolean;
			notification: boolean;
		};
		admin_creation: {
			email: boolean;
			notification: boolean;
		};
		admin_registration: {
			email: boolean;
			notification: boolean;
		};
		payment: {
			email: boolean;
			notification: boolean;
		};
		customer_registration: {
			email: boolean;
			notification: boolean;
		};
		customer_profile_updation: {
			email: boolean;
			notification: boolean;
		};
		lead_addition: {
			email: boolean;
			notification: boolean;
		};
		lead_updation: {
			email: boolean;
			notification: boolean;
		};
		lead_accepted: {
			email: boolean;
			notification: boolean;
		};
		lead_rejected: {
			email: boolean;
			notification: boolean;
		};
		lead_ingested: {
			email: boolean;
			notification: boolean;
		};
		lead_duplicated: {
			email: boolean;
			notification: boolean;
		};
		lead_returned: {
			email: boolean;
			notification: boolean;
		};
	};
	company_details: {
		company_name: string | null;
		company_number: string | null;
		company_address: string | null;
		company_phone: number | null;
		company_email: string | null;
	};
	created_by: Types.ObjectId | null;
}

export interface IMember extends IMemberSchema, IObjectId { }
