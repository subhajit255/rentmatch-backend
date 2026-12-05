import { Types } from "mongoose";
import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IChatUserPreferenceSchema extends ICreated {
	user_id: Types.ObjectId;
	target_user_id: Types.ObjectId;
	is_muted: boolean;
	muted_at: Date | null;
	is_blocked: boolean;
	blocked_at: Date | null;
}

export interface IChatUserPreference extends IChatUserPreferenceSchema, IObjectId {}
