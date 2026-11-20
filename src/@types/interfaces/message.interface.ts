import { SchemaDefinitionProperty, Types } from "mongoose";
import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";
export interface IMessageSchema extends ICreated {
	roomId: string,
	sender: string,
	receiver: string,
	content: string,
	messageType: string,
	property_id: string,
	fileUrl: string,
	read: boolean,
	readAt: string,
	deletedAt: string,
	deletedBy: string,
	reactions: string,
	repliedTo: string
}
export interface IMessage extends IMessageSchema, IObjectId { }
