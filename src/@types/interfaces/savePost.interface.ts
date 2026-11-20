import { ObjectId } from "mongoose";
import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface ISavePostSchema extends ICreated {
	user_object_id: ObjectId;
	post_object_id: ObjectId;
	status: string;
	is_active?: boolean;
}

export interface ISavePost extends ISavePostSchema, IObjectId { }
