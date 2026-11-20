import { ObjectId } from "mongoose";
import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IPermission {
	add: boolean;
	edit: boolean;
	view: boolean;
	delete: boolean;
}

export interface IMenuItem {
	title: string;
	icon: string;
	to: string;
	permission: IPermission;
	children?: IMenuItem[] | null;
}

export interface IUserPermissionSchema extends ICreated {
	user_id: ObjectId;
	role: string;
	role_description?: string;
	access: IMenuItem[];
}
export interface IUserPermission extends IUserPermissionSchema, IObjectId { }
