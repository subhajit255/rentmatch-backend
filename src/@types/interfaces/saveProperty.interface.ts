import { ObjectId } from "mongoose";
import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface ISavePropertySchema extends ICreated {
	user_object_id: ObjectId;
	property_object_id: ObjectId;
	status: string;
	is_active?: boolean;
}

export interface ISaveProperty extends ISavePropertySchema, IObjectId { }
