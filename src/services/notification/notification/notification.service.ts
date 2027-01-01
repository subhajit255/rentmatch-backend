import { ObjectId } from "mongoose";
import groupOwnerModel from "../../../model/models/usersManagmentModel/groupOwner.model";
import memberModel from "../../../model/models/usersManagmentModel/member.model";
import notificationModel from "../../../model/models/settingModel/notification.model";
import { getCurrentMongoDBFormattedDate } from "../../date/date.service";
import { sendPushToUsers } from "../firebase/sendPushNotification.services";

export const notifyUsers = async (payload: {
	userIds: Array<string | ObjectId | any>;
	title: string;
	message: string;
	clickUrl?: string;
	data?: Record<string, string>;
	sendPush?: boolean;
}) => {
	try {
		const uniqueUserIds = Array.from(
			new Set(
				(payload.userIds || [])
					.filter(Boolean)
					.map((id) => String(id))
			)
		);
		if (uniqueUserIds.length === 0) return [];

		// Prevent duplicate notifications within a 10-second window (e.g. double-submit / retries)
		const recentCutoff = new Date(Date.now() - 10_000);
		const existingRecent = await notificationModel
			.find(
				{
					user_id: { $in: uniqueUserIds },
					title: payload.title,
					message: payload.message,
					createdAt: { $gte: recentCutoff }
				},
				{ user_id: 1 }
			)
			.lean();
		const recentUserSet = new Set(existingRecent.map((d: any) => String(d.user_id)));
		const targetUserIds = uniqueUserIds.filter((id) => !recentUserSet.has(id));
		if (targetUserIds.length === 0) return [];

		const createdAt = getCurrentMongoDBFormattedDate();
		const docs = targetUserIds.map((user_id) => ({
			title: payload.title,
			message: payload.message,
			user_id,
			created_at: createdAt
		}));

		const savedNotifications = await notificationModel.insertMany(docs);

		if (payload.title && payload.message && payload.sendPush !== false) {
			sendPushToUsers(targetUserIds, {
				title: String(payload.title),
				body: String(payload.message),
				clickUrl: payload.clickUrl,
				data: payload.data
			}).catch((pushErr) => {
				console.error("[Firebase] Non-blocking push error in notifyUsers():", pushErr);
			});
		}

		return savedNotifications;
	} catch (error) {
		console.error("Error creating user notifications:", error);
		return [];
	}
};

export const notification = async (notificationPayload: any) => {
	try {
		// Fetch all group owners and the specific member for the given member_id
		const member_id = notificationPayload.member_id || notificationPayload.user_id;

		const groupOwners =
			notificationPayload.includeAdmins === false ? [] : await groupOwnerModel.find().lean();
		const member = member_id ? await memberModel.findById(member_id).lean() : null;

		const title = notificationPayload.title;
		const message = notificationPayload.message;

		// Combine & deduplicate user IDs from both owners and the single member
		const userIds = Array.from(
			new Set(
				[
					...groupOwners.map(owner => owner._id),
					member ? member._id : null
				]
					.filter((id): id is NonNullable<typeof id> => id !== null)
					.map(id => String(id))
			)
		);

		if (userIds.length === 0) return [];

		const recentCutoff = new Date(Date.now() - 10_000);
		const existingRecent = await notificationModel
			.find(
				{
					user_id: { $in: userIds },
					title,
					message,
					createdAt: { $gte: recentCutoff }
				},
				{ user_id: 1 }
			)
			.lean();
		const recentUserSet = new Set(existingRecent.map((d: any) => String(d.user_id)));
		const targetUserIds = userIds.filter((id) => !recentUserSet.has(id));
		if (targetUserIds.length === 0) return [];

		// Create notifications for each user ID
		const notifications = targetUserIds.map(user_id => ({
			title: title,
			message: message,
			user_id: user_id,
			created_at: getCurrentMongoDBFormattedDate()
		}));

		// Insert all notifications into the database
		const savedNotifications = await notificationModel.insertMany(notifications);

		// Send Firebase push notification non-blockingly (Web + Android + iOS)
		if (title && message && targetUserIds.length > 0 && notificationPayload.sendPush !== false) {
			sendPushToUsers(targetUserIds as any[], {
				title: String(title),
				body: String(message),
				clickUrl: notificationPayload.clickUrl,
				data: notificationPayload.data
			}).catch((pushErr) => {
				console.error("[Firebase] Non-blocking push error in notification():", pushErr);
			});
		}

		return savedNotifications;

	} catch (error) {
		console.error("Error creating notifications:", error);
		throw error;
	}
};

export const notificationShowAll = async (notificationPayload: any) => {
	try {
		const groupOwners = await groupOwnerModel.find().lean();
		const members = await memberModel.find().lean();
		const title = notificationPayload.title;
		const message = notificationPayload.message;
		const userIds = [
			...groupOwners.map(owner => owner._id),
			...members.map(member => member._id)
		];
		// Create notifications for each user ID
		const result = userIds.map(user_id => ({
			title: title,
			message: message,
			user_id: user_id,
			created_at: getCurrentMongoDBFormattedDate()
		}));
		const savedNotifications = await notificationModel.insertMany(result);

		// Send Firebase push notification non-blockingly (Web + Android + iOS)
		if (title && message && userIds.length > 0 && notificationPayload.sendPush !== false) {
			sendPushToUsers(userIds as any[], {
				title: String(title),
				body: String(message),
				clickUrl: notificationPayload.clickUrl,
				data: notificationPayload.data
			}).catch((pushErr) => {
				console.error("[Firebase] Non-blocking push error in notificationShowAll():", pushErr);
			});
		}

		return savedNotifications;

	} catch (error: any) {
		console.log("Notification Error", error);
		throw error;
	}
};


