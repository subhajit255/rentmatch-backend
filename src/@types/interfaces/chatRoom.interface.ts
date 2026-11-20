import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IChatRoomSchema extends ICreated {
	roomId: string,
	sender: string,
	receiver: string,
	content: string,
	messageType: string,
	fileUrl: string,
	read: boolean,
	readAt: string,
	deletedAt: string,
	deletedBy: string,
	reactions: string,
	repliedTo: string
}

export interface IChatRoom extends IChatRoomSchema, IObjectId { }
