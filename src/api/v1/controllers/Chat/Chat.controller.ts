import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";
import ChatUserPreferenceModel from "../../../../model/models/service/chat/chatUserPreference.model";
import UserReportModel from "../../../../model/models/usersManagmentModel/userReport.model";
import NotificationModel from "../../../../model/models/settingModel/notification.model";
import groupOwnerModel from "../../../../model/models/usersManagmentModel/groupOwner.model";
import memberModel from "../../../../model/models/usersManagmentModel/member.model";
import { getDetailsByEmail } from "../../../../services/common/commonFunction.service";
import { getCurrentMongoDBFormattedDate } from "../../../../services/date/date.service";
import { MESSAGE } from "../../../../constants/message";

const resolveTogglePreference = async (
	req: Request,
	res: Response,
	field: "is_muted" | "is_blocked",
	timestampField: "muted_at" | "blocked_at",
	explicitValue?: boolean
) => {
	const currentUser = req.user?.email ? await getDetailsByEmail(req.user.email) : null;
	if (!currentUser?._id) {
		return res.status(StatusCodes.UNAUTHORIZED).json({
			status: false,
			message: "Unauthorized"
		});
	}

	const targetUserId = String(req.body?.targetUserId || req.body?.target_user_id || "").trim();
	if (!targetUserId || !mongoose.isValidObjectId(targetUserId)) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			status: false,
			message: "Valid target user ID is required"
		});
	}

	if (String(currentUser._id) === targetUserId) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			status: false,
			message: "Cannot perform this action on your own account"
		});
	}

	const existing = await ChatUserPreferenceModel.findOne({
		user_id: currentUser._id,
		target_user_id: targetUserId
	}).lean();

	const nextValue =
		typeof explicitValue === "boolean"
			? explicitValue
			: !(existing?.[field] ?? false);

	const updated = await ChatUserPreferenceModel.findOneAndUpdate(
		{ user_id: currentUser._id, target_user_id: targetUserId },
		{
			$set: {
				[field]: nextValue,
				[timestampField]: nextValue ? new Date() : null
			}
		},
		{ upsert: true, new: true, setDefaultsOnInsert: true }
	).lean();

	const actionLabel =
		field === "is_muted"
			? nextValue ? "Conversation muted" : "Conversation unmuted"
			: nextValue ? "User blocked" : "User unblocked";

	return res.status(StatusCodes.OK).json({
		status: true,
		message: actionLabel,
		result: updated
	});
};

export const toggleMuteChat = async (req: Request, res: Response): Promise<any> => {
	try {
		const explicit = typeof req.body?.isMuted === "boolean"
			? req.body.isMuted
			: typeof req.body?.is_muted === "boolean"
				? req.body.is_muted
				: undefined;
		return await resolveTogglePreference(req, res, "is_muted", "muted_at", explicit);
	} catch (error) {
		console.error("Error toggling mute chat:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			status: false,
			message: "Failed to update mute preference",
			error
		});
	}
};

export const toggleBlockChat = async (req: Request, res: Response): Promise<any> => {
	try {
		const explicit = typeof req.body?.isBlocked === "boolean"
			? req.body.isBlocked
			: typeof req.body?.is_blocked === "boolean"
				? req.body.is_blocked
				: undefined;
		return await resolveTogglePreference(req, res, "is_blocked", "blocked_at", explicit);
	} catch (error) {
		console.error("Error toggling block chat:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			status: false,
			message: "Failed to update block preference",
			error
		});
	}
};

export const getChatPreferences = async (req: Request, res: Response): Promise<any> => {
	try {
		const currentUser = req.user?.email ? await getDetailsByEmail(req.user.email) : null;
		if (!currentUser?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				status: false,
				message: "Unauthorized"
			});
		}

		const targetUserId = String(req.params?.targetUserId || req.query?.targetUserId || "").trim();

		if (targetUserId) {
			if (!mongoose.isValidObjectId(targetUserId)) {
				return res.status(StatusCodes.BAD_REQUEST).json({
					status: false,
					message: "Invalid target user ID"
				});
			}

			const [mine, theirs] = await Promise.all([
				ChatUserPreferenceModel.findOne({
					user_id: currentUser._id,
					target_user_id: targetUserId
				}).lean(),
				ChatUserPreferenceModel.findOne({
					user_id: targetUserId,
					target_user_id: currentUser._id
				}).lean()
			]);

			return res.status(StatusCodes.OK).json({
				status: true,
				message: MESSAGE.get.succ,
				result: {
					target_user_id: targetUserId,
					is_muted: Boolean(mine?.is_muted),
					is_blocked: Boolean(mine?.is_blocked),
					blocked_by_other: Boolean(theirs?.is_blocked)
				}
			});
		}

		const [myPrefs, blockedMePrefs] = await Promise.all([
			ChatUserPreferenceModel.find({ user_id: currentUser._id }).lean(),
			ChatUserPreferenceModel.find({
				target_user_id: currentUser._id,
				is_blocked: true
			})
				.select("user_id")
				.lean()
		]);

		const blockedByOtherIds = blockedMePrefs.map((p: any) => String(p.user_id));

		return res.status(StatusCodes.OK).json({
			status: true,
			message: MESSAGE.get.succ,
			result: {
				preferences: myPrefs,
				muted_user_ids: myPrefs.filter((p: any) => p.is_muted).map((p: any) => String(p.target_user_id)),
				blocked_user_ids: myPrefs.filter((p: any) => p.is_blocked).map((p: any) => String(p.target_user_id)),
				blocked_by_other_ids: blockedByOtherIds
			}
		});
	} catch (error) {
		console.error("Error fetching chat preferences:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			status: false,
			message: "Failed to fetch chat preferences",
			error
		});
	}
};

export const getBlockedUsersList = async (req: Request, res: Response): Promise<any> => {
	try {
		const currentUser = req.user?.email ? await getDetailsByEmail(req.user.email) : null;
		if (!currentUser?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				status: false,
				message: "Unauthorized"
			});
		}

		const blockedDocs = await ChatUserPreferenceModel.find({
			user_id: currentUser._id,
			is_blocked: true
		})
			.populate("target_user_id", "first_name middle_name last_name email role profile_image user_name")
			.sort({ blocked_at: -1, updatedAt: -1 })
			.lean();

		const users = blockedDocs
			.filter((doc: any) => doc.target_user_id)
			.map((doc: any) => {
				const u = doc.target_user_id;
				const fullName =
					[u.first_name, u.middle_name, u.last_name].filter(Boolean).join(" ").trim() ||
					u.user_name ||
					u.email ||
					"User";
				return {
					_id: u._id,
					first_name: u.first_name || "",
					middle_name: u.middle_name || "",
					last_name: u.last_name || "",
					full_name: fullName,
					email: u.email || "",
					role: u.role || "",
					profile_image: u.profile_image || "",
					blocked_at: doc.blocked_at || doc.updatedAt || null
				};
			});

		return res.status(StatusCodes.OK).json({
			status: true,
			message: MESSAGE.get.succ,
			result: {
				count: users.length,
				users
			}
		});
	} catch (error) {
		console.error("Error fetching blocked users:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			status: false,
			message: "Failed to fetch blocked users",
			error
		});
	}
};

export const submitUserReport = async (req: Request, res: Response): Promise<any> => {
	try {
		const { reported_user_id, reason, details = "" } = req.body;
		const reporter = req.user?.email ? await getDetailsByEmail(req.user.email) : null;

		if (!reporter?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				status: false,
				message: "Unauthorized"
			});
		}

		if (!reported_user_id || !mongoose.isValidObjectId(reported_user_id)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				status: false,
				message: "Valid reported user ID is required"
			});
		}

		if (String(reporter._id) === String(reported_user_id)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				status: false,
				message: "You cannot report your own account"
			});
		}

		if (!reason || !String(reason).trim()) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				status: false,
				message: "Reason for reporting is required"
			});
		}

		const targetUser = await memberModel.findById(reported_user_id).lean();
		if (!targetUser) {
			return res.status(StatusCodes.NOT_FOUND).json({
				status: false,
				message: "Reported user not found"
			});
		}

		const report = await UserReportModel.create({
			reported_by: reporter._id,
			reported_user: targetUser._id,
			reason: String(reason).trim(),
			details: typeof details === "string" ? details.trim() : "",
			status: "PENDING"
		});

		const admins = await groupOwnerModel.find().select("_id").lean();
		if (admins.length > 0) {
			const reporterName =
				`${reporter.first_name || ""} ${reporter.last_name || ""}`.trim() || reporter.email;
			const reportedName =
				`${targetUser.first_name || ""} ${targetUser.last_name || ""}`.trim() || targetUser.email;
			const adminNotifications = admins.map((admin: any) => ({
				title: "New Chat User Report",
				message: `${reporterName} (${reporter.role}) reported ${reportedName} (${targetUser.role}) for: ${String(reason).trim()}. Please review in User Reports.`,
				user_id: String(admin._id),
				group_owner_id: String(admin._id),
				status: "UNREAD",
				created_at: getCurrentMongoDBFormattedDate()
			}));
			await NotificationModel.insertMany(adminNotifications);
		}

		return res.status(StatusCodes.CREATED).json({
			status: true,
			message: "Report submitted for admin review",
			result: report
		});
	} catch (error) {
		console.error("Error submitting user report:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			status: false,
			message: "Failed to submit report",
			error
		});
	}
};

export const listUserReports = async (req: Request, res: Response): Promise<any> => {
	try {
		const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
		const limit = Math.max(1, parseInt(String(req.query.limit || "10"), 10) || 10);
		const skip = (page - 1) * limit;
		const statusFilter = String(req.query.status || "").toUpperCase();

		const query: Record<string, any> = {};
		if (statusFilter && statusFilter !== "ALL") {
			query.status = statusFilter;
		}

		const totalItems = await UserReportModel.countDocuments(query);
		const reports = await UserReportModel.find(query)
			.populate("reported_by", "first_name last_name email role user_name member_id")
			.populate("reported_user", "first_name last_name email role user_name member_id")
			.populate("reviewed_by", "first_name last_name email role")
			.sort({ createdAt: -1 })
			.skip(skip)
			.limit(limit)
			.lean();

		return res.status(StatusCodes.OK).json({
			status: true,
			message: MESSAGE.get.succ,
			result: reports,
			pagination: {
				totalItems,
				totalPages: Math.max(1, Math.ceil(totalItems / limit)),
				currentPage: page,
				limit
			}
		});
	} catch (error) {
		console.error("Error listing user reports:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			status: false,
			message: "Failed to fetch user reports",
			error
		});
	}
};

export const reviewUserReport = async (req: Request, res: Response): Promise<any> => {
	try {
		const { id } = req.params;
		const { action, warning_message = "", admin_note = "" } = req.body;

		if (!id || !mongoose.isValidObjectId(id)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				status: false,
				message: "Valid report ID is required"
			});
		}

		const upperAction = String(action || "").toUpperCase();
		if (upperAction !== "WARN" && upperAction !== "DISMISS") {
			return res.status(StatusCodes.BAD_REQUEST).json({
				status: false,
				message: "Action must be WARN or DISMISS"
			});
		}

		const report = await UserReportModel.findById(id)
			.populate("reported_user", "first_name last_name email role")
			.lean();

		if (!report) {
			return res.status(StatusCodes.NOT_FOUND).json({
				status: false,
				message: "Report not found"
			});
		}

		const reviewer = req.user?.email
			? await groupOwnerModel.findOne({ email: req.user.email }).lean()
			: null;

		const newStatus = upperAction === "WARN" ? "WARNED" : "DISMISSED";
		const finalWarningMessage =
			String(warning_message || "").trim() ||
			`Official Warning: Your recent chat activity was reported for "${report.reason}" and verified by our moderation team. Please follow RentMatch community guidelines to avoid account suspension.`;

		const updatedReport = await UserReportModel.findByIdAndUpdate(
			id,
			{
				status: newStatus,
				warning_message: upperAction === "WARN" ? finalWarningMessage : "",
				admin_note: String(admin_note || "").trim(),
				reviewed_by: reviewer?._id || null,
				reviewed_at: new Date()
			},
			{ new: true }
		)
			.populate("reported_by", "first_name last_name email role user_name member_id")
			.populate("reported_user", "first_name last_name email role user_name member_id")
			.populate("reviewed_by", "first_name last_name email role")
			.lean();

		if (upperAction === "WARN" && report.reported_user) {
			const reportedUserId = String((report.reported_user as any)._id || report.reported_user);
			await NotificationModel.create({
				title: "Warning: Reported Chat Behavior",
				message: finalWarningMessage,
				user_id: reportedUserId,
				member_id: reportedUserId,
				status: "UNREAD",
				created_at: getCurrentMongoDBFormattedDate()
			});
		}

		return res.status(StatusCodes.OK).json({
			status: true,
			message:
				upperAction === "WARN"
					? "Report verified and warning notification sent to the reported user."
					: "Report dismissed.",
			result: updatedReport
		});
	} catch (error) {
		console.error("Error reviewing user report:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			status: false,
			message: "Failed to review report",
			error
		});
	}
};
