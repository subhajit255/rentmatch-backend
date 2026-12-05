import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../../constants/message";
import subscriptionModel from "../../../../../model/models/subscriptionModel/subscription.model";
import slugify from "slugify";
import memberSubscriptionModel from "../../../../../model/models/usersManagmentModel/memberSubscription.model";
import SubscriptionModel from "../../../../../model/models/subscriptionModel/subscription.model";
import { SUBSCRIPTION_ROLE_TYPE } from "../../../../../constants/status/status";

export const createSubscription = async (req: Request, res: Response): Promise<any> => {
	try {
		const { name, price, plan_type, role_type, cycles_for_subscription, description, features } = req.body;
		const slugifiedTitle: string = slugify(name, {
			lower: true,
			strict: true,
			replacement: "_" // Use underscore as a separator
		});
		const subscription = new SubscriptionModel({
			name,
			plan_type,
			role_type,
			slug: slugifiedTitle,
			price,
			cycles_for_subscription,
			description,
			features
		});
		const result = await subscription.save();
		return res.status(StatusCodes.CREATED).json({
			message: MESSAGE.post.succ,
			result: result
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Subscription creation unsuccessful!"),
			error
		});
	}
};

export const listSubscription = async (req: Request, res: Response): Promise<any> => {
	try {
		const { roel_type } = req.params;
		const roleType = (roel_type.toUpperCase() == SUBSCRIPTION_ROLE_TYPE.landlord ? SUBSCRIPTION_ROLE_TYPE.landlord : SUBSCRIPTION_ROLE_TYPE.property_manager)
		if (roleType) {
			console.log("roleType", roleType);
			const subscription = await subscriptionModel.find({ role_type: roleType, is_active: true }).sort({ createdAt: -1, _id: -1 }).lean();
			return res.status(StatusCodes.OK).json({
				message: MESSAGE.get.succ,
				result: subscription
			});
		} else {
			const subscription = await subscriptionModel.find().sort({ createdAt: -1, _id: -1 });
			return res.status(StatusCodes.OK).json({
				message: MESSAGE.get.succ,
				result: subscription
			});
		}

	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Subscription fetch unsuccessful!"),
			error
		});
	}
};

export const editSubscription = async (req: Request, res: Response): Promise<any> => {
	// Logic for editing a subscription
	const updatedSubscription = await subscriptionModel.findById(req.params.id, req.body, { new: true });
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: updatedSubscription
	});
};

export const updateSubscription = async (req: Request, res: Response): Promise<any> => {
	// Logic for updating a subscription
	const updatedSubscription = await subscriptionModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.put.succ,
		result: updatedSubscription
	});
};

export const statusUpdateSubscription = async (req: Request, res: Response): Promise<any> => {
	// Logic for updating a subscription
	let updatedSubscription;
	const currentSubscription = await subscriptionModel.findById(req.params.id);
	if (currentSubscription?.is_active) {
		updatedSubscription = await subscriptionModel.findByIdAndUpdate(req.params.id, { is_active: false }, { new: true });
	} else {
		updatedSubscription = await subscriptionModel.findByIdAndUpdate(req.params.id, { is_active: true }, { new: true });
	}
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.patch.succ,
		result: updatedSubscription
	});
};

export const deleteSubscription = async (req: Request, res: Response): Promise<any> => {
	// Logic for deleting a subscription
	await subscriptionModel.findByIdAndDelete(req.params.id);
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.delete.succ
	})
};


export const allMemberlist = async (req: Request, res: Response): Promise<any> => {
	try {
		const subscription = await memberSubscriptionModel.find().sort({ createdAt: -1, _id: -1 });
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: subscription
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Total Member Subscription List fetched unsuccessful!"),
			error
		});
	}
};
