import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../constants/message";
import { notification } from "../../../../services/notification/notification/notification.service";
import NotificationModel from "../../../../model/models/settingModel/notification.model";
import { getDetailsByEmail } from "../../../../services/common/commonFunction.service";
import { advancedFilterPaginate } from "../../../../services/common/paginate.service";

export const notificationList = async (req: Request, res: Response): Promise<any> => {
	const userDetails = await getDetailsByEmail(req.user.email);
	const { page, limit } = req.params;
	const Id = userDetails?._id;
	const memberInstances = await NotificationModel.find({ user_id: Id }).sort({ _id: -1 }).lean();
	// console.log("aaaaaaaaaaa", memberInstances, Id);
	const payload = {
		page: page,
		limit: limit,
	};
	const result = await advancedFilterPaginate(memberInstances, payload);

	// const memberInstances = await NotificationModel.find({ member_id: Id }).sort({ _id: -1 }).lean();
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: result
	});
};

// export const notificationStatus = async (req: Request, res: Response): Promise<any> => {
// 	const userDetails = await getDetailsByEmail(req.user.email);
// 	const Id = userDetails?._id || req.params.id;

// 	// const result = await NotificationModel.findByIdAndUpdate({
// 	// 	_id: Id,
// 	// }, {
// 	// 	status: "UNREAD"
// 	// }).lean();
// 	const result = await NotificationModel.find({ user_id: Id, status: "UNREAD" }).lean();
// 	if (!result) {
// 		return res.status(StatusCodes.NOT_FOUND).json({
// 			message: MESSAGE.get.succ,
// 			result: null
// 		});
// 	}

// 	const updatedResult = await NotificationModel.findByIdAndUpdate(
// 		Id,
// 		{ status: "READ" },
// 		{ new: true }
// 	).lean();

// 	return res.status(StatusCodes.OK).json({
// 		message: MESSAGE.get.succ,
// 		result: updatedResult
// 	});
// };

export const notificationMarkAsRead = async (req: Request, res: Response): Promise<any> => {

	const userDetails = await getDetailsByEmail(req.user.email);
	const memberId = userDetails?._id || req.params.memberId;

	const result = await NotificationModel.updateMany(
		{ user_id: memberId, status: "UNREAD" },
		// { member_id: memberId, status: "UNREAD" },
		{ status: "READ" }
	).lean();

	if (!result) {
		return res.status(StatusCodes.NOT_FOUND).json({
			message: MESSAGE.patch.succ,
			result: null
		});
	}

	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: result
	});
};

export const addNotification = async (req: Request, res: Response): Promise<any> => {
	const data = {
		member_id: req.body.member_id,
		competition_id: req.body.competition_id,
		title: req.body.title,
		message: req.body.message,
		receiver_id: req.body.receiver_id,
		reciver_role: req.body.reciver_role,
		sender_role: req.body.sender_role,
	}
	const result = await notification(data);

	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: result
	});
}