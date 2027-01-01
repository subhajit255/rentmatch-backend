import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";
import { MESSAGE } from "../../../../constants/message";
import { ROLES } from "../../../../constants/roles/roles";
import { notification } from "../../../../services/notification/notification/notification.service";
import NotificationModel from "../../../../model/models/settingModel/notification.model";
import MemberModel from "../../../../model/models/usersManagmentModel/member.model";
import GroupOwnerModel from "../../../../model/models/usersManagmentModel/groupOwner.model";
import { getDetailsByEmail } from "../../../../services/common/commonFunction.service";
import { advancedFilterPaginate } from "../../../../services/common/paginate.service";
import {
	registerDeviceToken,
	removeDeviceToken
} from "../../../../services/notification/firebase/sendPushNotification.services";
import { DevicePlatform } from "../../../../@types/interfaces/deviceToken.interface";

const ALLOWED_PLATFORMS: DevicePlatform[] = ["web", "android", "ios"];
const ALLOWED_STATUSES = ["READ", "UNREAD"];

export const notificationList = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = await getDetailsByEmail(req.user.email);
		if (!userDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				success: false,
				message: MESSAGE.custom("User not found")
			});
		}

		const { page, limit } = req.params;
		const statusQuery = typeof req.query.status === "string" ? req.query.status.toUpperCase() : "ALL";
		const userId = userDetails._id;

		const filter: Record<string, unknown> = { user_id: userId };
		if (ALLOWED_STATUSES.includes(statusQuery)) {
			filter.status = statusQuery;
		}

		const [memberInstances, unreadCount] = await Promise.all([
			NotificationModel.find(filter).sort({ _id: -1 }).lean(),
			NotificationModel.countDocuments({ user_id: userId, status: "UNREAD" })
		]);

		const payload = {
			page: page,
			limit: limit
		};
		const result = await advancedFilterPaginate(memberInstances, payload);

		return res.status(StatusCodes.OK).json({
			success: true,
			message: MESSAGE.get.succ,
			unread_count: unreadCount,
			result: result
		});
	} catch (error) {
		console.error("Error in notificationList:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: MESSAGE.get.fail
		});
	}
};

export const notificationMarkAsRead = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = await getDetailsByEmail(req.user.email);
		const memberId = userDetails?._id || req.params.memberId;

		const result = await NotificationModel.updateMany(
			{ user_id: memberId, status: "UNREAD" },
			{ status: "READ" }
		).lean();

		return res.status(StatusCodes.OK).json({
			success: true,
			message: MESSAGE.patch.succ,
			result: result
		});
	} catch (error) {
		console.error("Error in notificationMarkAsRead:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: MESSAGE.patch.fail
		});
	}
};

/**
 * Mark a single notification as READ or UNREAD for the logged-in user.
 * PATCH /notification/update-status/:id
 * Body: { status: "READ" | "UNREAD" } (defaults to "READ")
 */
export const notificationUpdateStatus = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = await getDetailsByEmail(req.user.email);
		if (!userDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				success: false,
				message: MESSAGE.custom("User not found")
			});
		}

		const id = String(req.params.id || "");
		if (!mongoose.Types.ObjectId.isValid(id)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: MESSAGE.custom("Invalid notification ID")
			});
		}

		const nextStatus = typeof req.body?.status === "string" ? req.body.status.toUpperCase() : "READ";
		if (!ALLOWED_STATUSES.includes(nextStatus)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: MESSAGE.custom("Status must be READ or UNREAD")
			});
		}

		const updated = await NotificationModel.findOneAndUpdate(
			{ _id: id, user_id: userDetails._id },
			{ $set: { status: nextStatus } },
			{ new: true }
		).lean();

		if (!updated) {
			return res.status(StatusCodes.NOT_FOUND).json({
				success: false,
				message: MESSAGE.custom("Notification not found")
			});
		}

		const unreadCount = await NotificationModel.countDocuments({
			user_id: userDetails._id,
			status: "UNREAD"
		});

		return res.status(StatusCodes.OK).json({
			success: true,
			message: MESSAGE.patch.succ,
			unread_count: unreadCount,
			result: updated
		});
	} catch (error) {
		console.error("Error in notificationUpdateStatus:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: MESSAGE.patch.fail
		});
	}
};

/**
 * Register or refresh an FCM device token for Web, Android, or iOS.
 * POST /notification/register-token
 * Body: { token: string, platform: "web" | "android" | "ios", device_id?: string, device_name?: string }
 */
export const registerFcmToken = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = await getDetailsByEmail(req.user.email);
		if (!userDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				success: false,
				message: MESSAGE.custom("User not found")
			});
		}

		const { token, platform, device_id, device_name } = req.body || {};
		if (!token || typeof token !== "string" || !token.trim()) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: MESSAGE.custom("FCM token is required")
			});
		}

		const normalizedPlatform = String(platform || "web").toLowerCase() as DevicePlatform;
		if (!ALLOWED_PLATFORMS.includes(normalizedPlatform)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: MESSAGE.custom("platform must be one of: web, android, ios")
			});
		}

		const userModel =
			req.user.role === ROLES.super_admin || req.user.role === ROLES.admin
				? "group_owners"
				: "members";

		const saved = await registerDeviceToken({
			userId: userDetails._id,
			userModel,
			token,
			platform: normalizedPlatform,
			deviceId: device_id ? String(device_id) : null,
			deviceName: device_name ? String(device_name) : null
		});

		if (userModel === "members") {
			await MemberModel.findByIdAndUpdate(userDetails._id, {
				$set: { fcm_token: token.trim() }
			});
		} else {
			await GroupOwnerModel.findByIdAndUpdate(userDetails._id, {
				$set: { fcm_token: token.trim() }
			});
		}

		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Device token registered successfully",
			result: saved
		});
	} catch (error) {
		console.error("Error in registerFcmToken:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: MESSAGE.custom("Failed to register device token")
		});
	}
};

/**
 * Remove/deactivate an FCM device token (call on logout).
 * DELETE /notification/remove-token
 * Body: { token: string }
 */
export const removeFcmToken = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = await getDetailsByEmail(req.user.email);
		if (!userDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				success: false,
				message: MESSAGE.custom("User not found")
			});
		}

		const { token } = req.body || {};
		if (!token || typeof token !== "string" || !token.trim()) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: MESSAGE.custom("FCM token is required")
			});
		}

		await removeDeviceToken({
			userId: userDetails._id,
			token
		});

		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Device token removed successfully"
		});
	} catch (error) {
		console.error("Error in removeFcmToken:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: MESSAGE.custom("Failed to remove device token")
		});
	}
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
		clickUrl: req.body.click_url,
		data: req.body.data
	};
	const result = await notification(data);

	return res.status(StatusCodes.OK).json({
		success: true,
		message: MESSAGE.get.succ,
		result: result
	});
};
