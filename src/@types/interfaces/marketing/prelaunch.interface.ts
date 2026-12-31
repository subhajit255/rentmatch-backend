import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export type PrelaunchRole = "renter" | "landlord" | "agent";
export type AustralianState = "NSW" | "VIC" | "QLD" | "WA" | "SA" | "TAS" | "ACT" | "NT";
export type PrelaunchStatus = "registered" | "invited" | "converted" | "unsubscribed";

export interface IPrelaunchWaitlistSchema extends ICreated {
	role: PrelaunchRole;
	first_name: string;
	email: string;
	suburb: string;
	state: AustralianState;
	agreed_to_privacy: boolean;
	waitlist_position: number;
	source: string;
	status: PrelaunchStatus;
	createdAt?: Date;
	updatedAt?: Date;
}

export interface IPrelaunchWaitlist extends IPrelaunchWaitlistSchema, IObjectId {}
