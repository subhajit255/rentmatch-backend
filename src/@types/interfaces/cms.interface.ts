import { ICreated } from "../general.interface";
import { IObjectId } from "../objectId.interface";

export interface IFAQSchema extends ICreated {
	name: string | null;
	description: string | null;
	is_active: boolean;
}

export interface IFAQ extends IFAQSchema, IObjectId { }

export interface IPrivacyPolicychema extends ICreated {
	title: string | null;
	content: string | null;
	status: string | null;
	role:string;
	last_edited_by: string | null;
	type: string | null;
	publishedAt: Date | null;
}

export interface IPrivacyPolicy extends IPrivacyPolicychema, IObjectId { }


export interface IFeedBackSchema extends ICreated {
	rating: number,
	subject: string,
	commend: string,
	role: string,
	member_id: string | null,
	is_active: boolean

}
export interface IFB extends IFeedBackSchema, IObjectId { }


export interface IHelpDeskSchema extends ICreated {
	support_type: string,
	issue: string,
	member: string
}
export interface IHD extends IHelpDeskSchema, IObjectId { }
export interface IWWDSchema extends ICreated {
	section_type: string,
	section_no: number,
	question: string,
	ans: string,
	subInfo: [{
		title: string,
		desc: string,
		icon: string
	}],
	status: string
}
// export interface IWWDSchema extends ICreated {
// 	title: string,
// 	description: string,
// 	status: string
// }
export interface IWWD extends IWWDSchema, IObjectId { }