import { Types } from "mongoose";
import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export type DevicePlatform = "web" | "android" | "ios";
export type DeviceUserModel = "members" | "group_owners";

export interface IDeviceTokenSchema extends ICreated {
	user_id: Types.ObjectId;
	user_model: DeviceUserModel;
	token: string;
	platform: DevicePlatform;
	device_id?: string | null;
	device_name?: string | null;
	is_active: boolean;
	last_used_at: Date;
}

export interface IDeviceToken extends IDeviceTokenSchema, IObjectId {}
