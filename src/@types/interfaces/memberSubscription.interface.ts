import { SchemaDefinitionProperty, Types } from "mongoose";
import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";
export interface IMemberSubscriptionSchema extends ICreated {
	member_id: Types.ObjectId;
	subscription_id: Types.ObjectId;
	price: number;
	start_date: SchemaDefinitionProperty<Date>;
	end_date: SchemaDefinitionProperty<Date>;
	features: string;
	discription: string;
	status: string;
}

export interface IMemberSubscription extends IMemberSubscriptionSchema, IObjectId { }
