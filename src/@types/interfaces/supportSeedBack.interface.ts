import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";



export interface IssueAction {
	action_type: string;
	actor_role: string;
	message?: string;
	status?: string;
	timestamp: Date;
	attachments?: string[];
}
export interface ISupportSeedBackSchema extends ICreated {
	user_id: string;
	ticket_number: string;
	support_type: string;
	status: string;
	priority: string;
	issue_desc: string;
	issue_actions: IssueAction[];
	created_at: Date;
	updated_at: Date;
}

export interface ISupportSeedBack extends ISupportSeedBackSchema, IObjectId { }
