import { Request, Response } from "express";
import { getDetailsByEmail } from "../../../../../services/common/commonFunction.service";
import FeedBackModel from "../../../../../model/models/cms/faq/feedback.model";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../../constants/message";
import { ROLES } from "../../../../../constants/roles/roles";
import WhatwedoModel from "../../../../../model/models/cms/faq/whatwedo.model";
import ContactUsModel from "../../../../../model/marketing/contactUs.model";


export const sendFeedback = async (req: Request, res: Response): Promise<any> => {

	const { commend, rating, subject } = req.body;
	const userDetails = await getDetailsByEmail(req.user.email);

	const isCreated = await FeedBackModel.findOneAndUpdate(
		{ member_id: userDetails?._id },
		{
			$set: {
				rating: rating,
				role: userDetails?.role,
				subject: subject,
				commend: commend,
			},
		},
		{
			new: true,   // return updated document
			upsert: true // create if not exists
		}
	);

	return res.status(StatusCodes.CREATED).json({
		message: MESSAGE.post.succ,
		result: isCreated
	})
}
export const featureFeedbackUpdate = async (req: Request, res: Response): Promise<any> => {
	const { id } = req.params;
	const feedback = await FeedBackModel.findById(id);
	const isUpdate = await FeedBackModel.findOneAndUpdate(
		{ _id: id },
		{
			$set: {
				is_active: !feedback?.is_active
			}
		},
		{
			new: true,
			upsert: true
		}
	);
	return res.status(StatusCodes.CREATED).json({
		message: MESSAGE.post.succ,
		result: isUpdate
	})
}

export const sendFeedbackList = async (req: Request, res: Response): Promise<any> => {

	let userDetails;
	if (req.user?.role) {
		userDetails = await getDetailsByEmail(req.user.role);
	}
	try {
		const query =
			userDetails?.role === ROLES.super_admin
				? {}
				: { member: userDetails?._id };
		// console.log("query", query);

		const feedbackList = await FeedBackModel.find(query).populate('member_id', { first_name: 1, last_name: 1, profile_image: 1 }).sort({ updatedAt: -1 }).lean();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: feedbackList
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Feedback fetch unsuccessful!"),
			error
		});
	}
}

export const cmsFeedbackList = async (req: Request, res: Response): Promise<any> => {


	try {
		const feedbackList = await FeedBackModel.find({ is_active: true }).populate('member_id', { first_name: 1, last_name: 1, profile_image: 1 }).sort({ rating: -1 }).limit(10).lean();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: feedbackList
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
}

//what_we_do
export const addWhatWeDo = async (req: Request, res: Response): Promise<any> => {
	const {
		section_type,
		section_no,
		question,
		ans,
		subInfo
	} = req.body;

	try {
		const isCreated = await WhatwedoModel.create({
			section_type,
			section_no,
			question,
			ans,
			subInfo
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

export const listWhatWeDo = async (req: Request, res: Response): Promise<any> => {
	try {
		const whatWeDoList = await WhatwedoModel.find().lean();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: whatWeDoList
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
}

//addContactUs
export const addContactUs = async (req: Request, res: Response): Promise<any> => {
	const {
		name,
		email,
		subject,
		phone,
		description
	} = req.body;
	try {
		const isCreated = await ContactUsModel.create({
			name,
			email,
			subject,
			phone,
			description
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

export const listContactUs = async (req: Request, res: Response): Promise<any> => {
	try {
		const contactUsList = await ContactUsModel.find();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: contactUsList
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.get.fail,
			error
		});
	}
}