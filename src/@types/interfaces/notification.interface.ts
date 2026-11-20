import { Types } from "mongoose";
import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface INotificationSchema extends ICreated {
	title: string | null;
	message: string | null;
	created_at: string | null;
	status: string | null;
	member_id?: string | null;
	group_owner_id?: string | null;
	user_id: string | null;
	competition_id: string | null;
	receiver_id: string | null;
	receiver_role: string | null;
	sender_role: string | null;
	sender_id: string | null;
}

export interface INotification extends INotificationSchema, IObjectId { }
