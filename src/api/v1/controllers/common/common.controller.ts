import mongoose from "mongoose";
import { query, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../constants/message";
import { findEmailToUserDetails, getDetailsByEmail } from "../../../../services/common/commonFunction.service";
import memberDeleteModel from "../../../../model/models/usersManagmentModel/memberDelete.model";
import memberModel from "../../../../model/models/usersManagmentModel/member.model";
import appVersionModel from "../../../../model/models/settingModel/appVersion.model";
import HelpDeskModel from "../../../../model/models/cms/faq/helpDesh.model";
import { ROLES } from "../../../../constants/roles/roles";
import SupportFeedBackModel from "../../../../model/models/service/supportSeedBack/supportSeedBack.schema";
import { advancedFilterPaginate, advancedFilterPaginateaa } from "../../../../services/common/paginate.service";

export const memberSubscriptionStatus = async (req: Request, res: Response): Promise<any> => {
	try {
		const subscriptionStatus = await appVersionModel.find({}, { subscription_status: 1 });
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: subscriptionStatus
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
};

export const memberSubscriptionStatusUpdate = async (req: Request, res: Response): Promise<any> => {
	try {
		const { vlu } = req.params;
		const subscriptionStatus = await appVersionModel.findOneAndUpdate(
			{}, // Empty filter to target the first document
			{ subscription_status: vlu }, // Update operation
			{ new: true, upsert: true } // Options: return the updated document, create if not found
		);
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: subscriptionStatus.subscription_status
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
};

export const appVersionUpdate = async (req: Request, res: Response): Promise<any> => {
	try {
		const { type, vlu } = req.body;
		if (type == 'android') {
			const subscriptionStatus = await appVersionModel.findOneAndUpdate(
				{}, // Empty filter to target the first document
				{ app_version_android: vlu }, // Update operation
				{ new: true, upsert: true } // Options: return the updated document, create if not found
			);
			return res.status(StatusCodes.OK).json({
				message: MESSAGE.get.succ,
				result: subscriptionStatus.app_version_android
			});
		} else if (type == 'ios') {
			const subscriptionStatus = await appVersionModel.findOneAndUpdate(
				{}, // Empty filter to target the first document
				{ app_version_ios: vlu }, // Update operation
				{ new: true, upsert: true } // Options: return the updated document, create if not found
			);
			return res.status(StatusCodes.OK).json({
				message: MESSAGE.get.succ,
				result: subscriptionStatus.app_version_ios
			});
		}
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
}

export const appVersionChecking = async (req: Request, res: Response): Promise<any> => {
	try {
		const { type, vlu } = req.params;
		let subscriptionStatus;
		if (type == 'android') {
			subscriptionStatus = await appVersionModel.findOne({ app_version_android: vlu });
		} else if (type == 'ios') {
			subscriptionStatus = await appVersionModel.findOne({ app_version_ios: vlu });
		}
		const exists = !!subscriptionStatus; // Convert to boolean
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: exists
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
};

export const deleteAccountweb = async (req: Request, res: Response): Promise<any> => {
	try {
		const { email } = req.body;
		const fetchMemberId = await memberModel.findOne({ email: email }).lean();
		//create member delete
		const memberDelete: any = new memberDeleteModel({
			member_object_id: fetchMemberId?._id,
			member_id: fetchMemberId?.member_id,
			first_name: fetchMemberId?.first_name,
			middle_name: fetchMemberId?.middle_name,
			last_name: fetchMemberId?.last_name,
			email: fetchMemberId?.email,
			otp: fetchMemberId?.otp,
			expiresAt: fetchMemberId?.expiresAt,
			user_name: fetchMemberId?.user_name,
			password: fetchMemberId?.password,
			date_of_birth: fetchMemberId?.date_of_birth,
			gender: fetchMemberId?.gender,
			phone_number: fetchMemberId?.phone_number,
			phone_extension: fetchMemberId?.phone_extension,
			role: fetchMemberId?.role,
			company: fetchMemberId?.company,
			address_line_1: fetchMemberId?.address_line_1,
			address_line_2: fetchMemberId?.address_line_2,
			city: fetchMemberId?.city,
			state: fetchMemberId?.state,
			zip: fetchMemberId?.zip,
			country: fetchMemberId?.country,
			contact_label: fetchMemberId?.contact_label,
			member_status: fetchMemberId?.member_status,
			is_verified: fetchMemberId?.is_verified,
			is_registered: fetchMemberId?.is_registered,
			is_subscribe: fetchMemberId?.is_subscribe,
			devices_token: fetchMemberId?.devices_token,
			date: fetchMemberId?.date,
			last_login_date: fetchMemberId?.last_login_date,
		}).save();

		//delete member
		const deleteMember = await memberModel.deleteOne({ _id: fetchMemberId?._id });

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.delete.succ,
			result: fetchMemberId
		});

	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
};

// Your Issue
// Support Type *

// ***********************************************************************************
export const addHelpDeak = async (req: Request, res: Response): Promise<any> => {
	const { support_type, issue } = req.body();
	const userDetails = await getDetailsByEmail(req.user.role);
	try {
		const isCreated = await HelpDeskModel.create({
			support_type: support_type,
			issue: issue,
			member: userDetails?._id
		})
		return res.status(StatusCodes.CREATED).json({
			message: MESSAGE.post.succ,
			result: isCreated
		})
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
}

export const listHelpDeak = async (req: Request, res: Response): Promise<any> => {
	const userDetails = await getDetailsByEmail(req.user.role);

	const query =
		userDetails?.role === ROLES.super_admin
			? {}
			: { member: userDetails?._id };

	const fetchData = await HelpDeskModel.find(query).lean();
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: fetchData,
	});
}


// CREATE Ticket
export const createTicket = async (req: Request, res: Response): Promise<any> => {
	console.log("sdfvgbhj", req.user);
	const {
		support_type,
		priority,
		issue_desc,
		issue_actions
	} = req.body;

	const ticket_number = Math.floor(Math.random() * 1000000).toString();
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	console.log("userDetails", userDetails);

	try {
		const findByIdUser = await SupportFeedBackModel.findOne({
			user_id: userDetails?._id,
			support_type: support_type,
			status: { $in: ["OPEN", "IN-PROGRESS"] }
		}).lean();

		if (findByIdUser) {
			return res.status(StatusCodes.OK).json({
				message: MESSAGE.custom("You already have an open ticket"),
				result: findByIdUser,
			});
		}
		const ticket = await SupportFeedBackModel.create({
			// { ticket_number, status: { $in: ["OPEN", "IN-PROGRESS"] } }, {
			user_id: userDetails?._id,
			ticket_number,
			support_type,
			priority,
			issue_desc,
			issue_actions
		});
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.post.succ,
			result: ticket,
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.post.fail,
			error
		});
	}
}

// GET all tickets
export const getTickets = async (req: Request, res: Response): Promise<any> => {
	const { page, limit } = req.params;
	const userDetails = await getDetailsByEmail(req.user.email);
	const query = userDetails?.role === ROLES.super_admin || userDetails?.role === ROLES.admin ? {} : { user_id: userDetails?._id };
	try {
		const tickets = await SupportFeedBackModel.find(query).populate("user_id").sort({ createdAt: -1 }).lean();
		const result = await advancedFilterPaginate(tickets as any, { page, limit });
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: result.data,
			pagination: {
				totalItems: result.totalItems,
				totalPages: result.totalPages,
				currentPage: result.currentPage,
				limit
			}
		});

	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
}

// Filter for a ticket the current user may access: admins any ticket, others only their own.
// Returns null for a missing/invalid id or unknown user (an undefined `_id` would match any ticket).
const ticketAccessFilter = async (req: Request): Promise<Record<string, unknown> | null> => {
	const id = req.params.id;
	if (!id || !mongoose.isValidObjectId(id)) return null;
	const userDetails = await getDetailsByEmail(req.user?.email);
	if (!userDetails?._id) return null;
	return userDetails.role === ROLES.super_admin || userDetails.role === ROLES.admin
		? { _id: id }
		: { _id: id, user_id: userDetails._id };
};

// GET ticket by ID
export const getTicket = async (req: Request, res: Response): Promise<any> => {
	const filter = await ticketAccessFilter(req);
	if (!filter) return res.status(StatusCodes.BAD_REQUEST).json({ message: "Invalid ticket id" });
	try {
		const ticket = await SupportFeedBackModel.findOne(filter).populate("user_id").lean();

		if (!ticket) return res.status(404).json({ message: "Ticket not found" });

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: ticket,
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
}

// UPDATE ticket fields
export const updateTicket = async (req: Request, res: Response): Promise<any> => {
	const {
		support_type,
		priority,
		issue_desc,
		issue_actions
	} = req.body;
	const filter = await ticketAccessFilter(req);
	if (!filter) return res.status(StatusCodes.BAD_REQUEST).json({ message: "Invalid ticket id" });
	try {
		// no upsert: updating a non-existent/foreign ticket must not create one
		const ticket = await SupportFeedBackModel.findOneAndUpdate(filter, {
			$set: {
				issue_actions
			}
		});
		if (!ticket) return res.status(404).json({ message: "Ticket not found" });
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: ticket,
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
}

// ADD an action (comment/status change)
export const addAction = async (req: Request, res: Response): Promise<any> => {
	const filter = await ticketAccessFilter(req);
	if (!filter) return res.status(StatusCodes.BAD_REQUEST).json({ message: "Invalid ticket id" });
	try {
		const ticket = await SupportFeedBackModel.findOne(filter);
		if (!ticket) return res.status(404).json({ message: "Ticket not found" });


		if (req.body.status) {
			ticket.status = req.body.status;
		}
		await ticket.save();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.put.succ,
			result: ticket,
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.put.fail,
			error
		});
	}
}

// DELETE Ticket
export const deleteTicket = async (req: Request, res: Response): Promise<any> => {
	const filter = await ticketAccessFilter(req);
	if (!filter) return res.status(StatusCodes.BAD_REQUEST).json({ message: "Invalid ticket id" });
	try {
		const deleted = await SupportFeedBackModel.findOneAndDelete(filter);
		if (!deleted) return res.status(404).json({ message: "Ticket not found" });
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.delete.succ,
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.delete.fail,
			error
		});
	}
}
