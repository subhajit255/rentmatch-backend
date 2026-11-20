import { SchemaDefinitionProperty } from "mongoose";
import { Gender } from "../types/gender/gender.types";
import { landlordRole } from "../types/role/roles.types";
import { ICreated } from "./general.interface";
import { IObjectId } from "./objectId.interface";

export interface IlandlordSchema extends ICreated {
	name: string;
	password: string | null;
	role: landlordRole;
	email: string;
	gender: Gender;
	address_line_1: string | null;
	address_line_2: string | null;
	city: string | null;
	state: string | null;
	country: string | null;
	zip: string | null;
	phone_number: number | null;
	phone_extension: number | null;
	is_registered: boolean; // This field is for checking whether the user is registered or not.
	is_active: boolean; // This field is for chat support, that whether the user is online or not.
	is_disabled: boolean; // This field is to disable Group Owners from accessing their Profile (i.e if is_disabled = true, then particular owner will not able to login)
	devices_token: string | null;
	otp: string | null;
	expiresAt: Date | null;
	last_login_date: SchemaDefinitionProperty<Date | null>;
}

export interface Ilandlord extends IlandlordSchema, IObjectId { }
