import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../constants/message";
import groupOwnerModel from "../../../../model/models/usersManagmentModel/groupOwner.model";
import { ROLES } from "../../../../constants/roles/roles";
import mongoose, { Model, Types } from "mongoose";
import service from "../../../../services";
import GroupOwnerModel from "../../../../model/models/usersManagmentModel/groupOwner.model";
import { advancedFilterPaginate } from "../../../../services/common/paginate.service";
import MemberModel from "../../../../model/models/usersManagmentModel/member.model";
import { getDetailsByEmail } from "../../../../services/common/commonFunction.service";
import { notifyUsers } from "../../../../services/notification/notification/notification.service";
import { uploadImageToS3Service } from "../../../../services/uploadImageS3/UploadImageS3";
import PropertyModel from "../../../../model/models/propertyModel/Property.model";
import PropatyPostModel from "../../../../model/models/propertyModel/propertyPostModel/propatyPost.model";
import MessageModel from "../../../../model/models/service/chat/messag.model";
import ScheduleModel from "../../../../model/models/service/schedule/schedule.model";
import RolePermissionModel from "../../../../model/models/service/rolePermission/rolePermission.model";
import MemberSubscriptionModel from "../../../../model/models/usersManagmentModel/memberSubscription.model";
import { SUBSCRIPTION_STATUS } from "../../../../constants/status/status";
import { subscribe } from "diagnostics_channel";
import { checkUserSubscription } from "../../../../utils/helper";
import SubscriptionModel from "../../../../model/models/subscriptionModel/subscription.model";
import { notification } from "../../../../services/notification/notification/notification.service";

export const memberList = async (req: Request, res: Response): Promise<any> => {
	let { role, page, limit } = req.params;
	role = role.toUpperCase().replace(/_/g, " ");
	const payload = {
		page: page,
		limit: limit
	};
	// console.log("role", role);

	let model: Model<any>;
	if (role === ROLES.super_admin || role === ROLES.admin) {
		model = GroupOwnerModel;
	} else if (role === ROLES.property_manager || role === ROLES.tenant || role === ROLES.landlord) {
		model = MemberModel;
	} else {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Unauthorised Role!")
		});
	}
	try {
		const members = await model.find({ role }).sort({ createdAt: -1, _id: -1 });
		// console.log("members", members);

		const membersWithPermission = [];
		for (let user of members) {
			const userSubscription = await checkUserSubscription(user?._id);

			const permission = await RolePermissionModel.findOne({ user_id: user._id }).lean();
			membersWithPermission.push({
				...user.toObject(),
				rolePermission: permission,
				subscription_details: userSubscription
			});
		}
		console.log("membersWithPermission", membersWithPermission);

		const result = await advancedFilterPaginate(membersWithPermission, payload);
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
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

// export const memberList = async (req: Request, res: Response): Promise<any> => {
// 	try {
// 		let { role } = req.params;
// 		const { page = "1", limit = "10" } = req.query;

// 		const pageNumber = Number(page);
// 		const limitNumber = Number(limit);

// 		role = role.toUpperCase().replace(/_/g, " ");
// 		console.log("role", role);

// 		let model: Model<any>;
// 		if (role === ROLES.super_admin || role === ROLES.admin) {
// 			model = GroupOwnerModel;
// 		} else if (
// 			role === ROLES.property_manager ||
// 			role === ROLES.tenant ||
// 			role === ROLES.landlord
// 		) {
// 			model = MemberModel;
// 		} else {
// 			return res.status(StatusCodes.BAD_REQUEST).json({
// 				message: MESSAGE.custom("Unauthorised Role!")
// 			});
// 		}

// 		//  Pagination at DB level
// 		const skip = (pageNumber - 1) * limitNumber;

// 		const [members, totalItems] = await Promise.all([
// 			model.find({ role }).skip(skip).limit(limitNumber).lean(),
// 			model.countDocuments({ role })
// 		]);

// 		// Fetch subscriptions & permissions in parallel
// 		const membersWithPermission = await Promise.all(
// 			members.map(async (user) => {
// 				const [subscription, permission] = await Promise.all([
// 					MemberSubscriptionModel.findOne({ member_id: user._id })
// 						.populate("member_id")
// 						.lean(),
// 					RolePermissionModel.findOne({ user_id: user._id }).lean()
// 				]);

// 				return {
// 					...user,
// 					rolePermission: permission,
// 					subscriptionDetails: subscription
// 				};
// 			})
// 		);

// 		return res.status(StatusCodes.OK).json({
// 			message: MESSAGE.get.succ,
// 			result: membersWithPermission,
// 			pagination: {
// 				totalItems,
// 				totalPages: Math.ceil(totalItems / limitNumber),
// 				currentPage: pageNumber,
// 				limit: limitNumber
// 			}
// 		});
// 	} catch (error) {
// 		return res.status(StatusCodes.BAD_REQUEST).json({
// 			message: MESSAGE.error,
// 			error
// 		});
// 	}
// };

export const userStatusUpdate = async (req: Request, res: Response): Promise<any> => {
	let { role, uid } = req.params;
	let user;
	role = role.toUpperCase().replace(/_/g, " ");
	let model: Model<any>;
	if (role === ROLES.super_admin || role === ROLES.admin) {
		model = GroupOwnerModel;
	} else if (role === ROLES.property_manager || role === ROLES.tenant || role === ROLES.landlord) {
		model = MemberModel;
	} else {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Unauthorised Role!")
		});
	}
	try {
		const user = await model.findById(uid);

		if (!user) {
			return res.status(StatusCodes.NOT_FOUND).json({
				message: MESSAGE.custom("User not found")
			});
		}
		user.is_active = !user.is_active;
		await user.save();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: user
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const adminList = async (req: Request, res: Response): Promise<any> => {
	try {
		const adminList = await groupOwnerModel.find({ role: "ADMIN" }).sort({ createdAt: -1 }).lean();

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.custom("Admin fetch successfully!"),
			adminList
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Admin fetch unsuccessful!"),
			error
		});
	}
};

export const memberManagementDetails = async (req: Request, res: Response): Promise<any> => {
	const { uid } = req.params;
	try {
		const member = await MemberModel.findById(uid).lean();
		let memberSubscription = null;

		if (member?.is_subscribe) {
			memberSubscription = await MemberSubscriptionModel.findOne({
				member_id: member._id,
				status: SUBSCRIPTION_STATUS.approved
			})
				.sort({ createdAt: -1 })
				.populate({
					path: "subscription_id",
					select: "name price duration" // optimize payload
				})
				.lean();
		}

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: member
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const memberManagementPropertyList = async (req: Request, res: Response): Promise<any> => {
	const { page, limit, uid } = req.params;
	try {
		const propertyList = await PropertyModel.find({ created_by: uid, status: { $ne: "DRAFT" } })
			.populate("created_by")
			.populate("property_details.basic.property_type_id")
			.sort({ createdAt: -1 })
			.lean();
		// console.log("propertyList", propertyList);

		const result = await advancedFilterPaginate(propertyList as any, {
			page: parseInt(page),
			limit: parseInt(limit)
		});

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
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const memberPropertydetails = async (req: Request, res: Response): Promise<any> => {
	const { propertyId } = req.params;
	try {
		const propertyList = await PropertyModel.findById(propertyId)
			.populate("created_by")
			.populate("property_details.basic.property_type_object_id")
			.sort({ createdAt: -1 })
			.lean();

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: propertyList
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};
export const memberManagementPostList = async (req: Request, res: Response): Promise<any> => {
	const { page, limit, uid } = req.params;
	try {
		const propertyPostList = await PropatyPostModel.find({ created_by: new mongoose.Types.ObjectId(uid) })
			.populate("created_by")
			.populate("property_type_object_id")
			.sort({ createdAt: -1 })
			.lean();
		const result = await advancedFilterPaginate(propertyPostList as any, {
			page: parseInt(page),
			limit: parseInt(limit)
		});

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
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const memberManagementPostDetails = async (req: Request, res: Response): Promise<any> => {
	const { postId } = req.params;
	try {
		const propertyPostDetails = await PropatyPostModel.findById(postId)
			.populate("created_by")
			.populate("property_type_object_id")
			.sort({ createdAt: -1 })
			.lean();

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: propertyPostDetails
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const memberManagementChatList = async (req: Request, res: Response): Promise<any> => {
	const userObjectId = new Types.ObjectId(req.params.userObjectId);

	try {
		const chatUsersList = await MessageModel.aggregate([
			{
				$match: {
					$or: [{ sender: userObjectId }, { receiver: userObjectId }]
				}
			},
			{ $sort: { createdAt: -1 } },
			{
				$addFields: {
					chatPartnerId: {
						$cond: [{ $eq: ["$sender", userObjectId] }, "$receiver", "$sender"]
					}
				}
			},
			{
				$group: {
					_id: "$chatPartnerId",
					lastMessage: { $first: "$content" },
					lastMessageTime: { $first: "$createdAt" }
				}
			},
			{
				$lookup: {
					from: "members",
					localField: "_id",
					foreignField: "_id",
					as: "memberDetails" // This name must match below
				}
			},
			{ $unwind: "$memberDetails" },
			{
				$project: {
					_id: 0,
					userId: "$_id",
					// Correct way to join first and last name
					fullName: {
						$concat: ["$memberDetails.first_name", " ", "$memberDetails.last_name"]
					},
					email: "$memberDetails.email",
					role: "$memberDetails.role",
					profileImage: "$memberDetails.profile_image",
					lastMessage: 1,
					lastMessageTime: 1
				}
			},
			{ $sort: { lastMessageTime: -1 } }
		]);

		// Return the response
		return res.status(200).json({
			success: true,
			message: "Chat users retrieved successfully",
			result: chatUsersList
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const memberManagementChatDetails = async (req: Request, res: Response): Promise<any> => {
	const { rid, sid } = req.params;

	try {
		const userChatList = await MessageModel.find({
			sender: { $in: [sid, rid] },
			receiver: { $in: [sid, rid] }
		})
			.populate("sender receiver", "email _id role last_name first_name")
			.sort({ createdAt: 1 })
			.lean();

		return res.status(200).json({
			success: true,
			message: "Chat users retrieved successfully",
			result: userChatList
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const memberManagementScheduleList = async (req: Request, res: Response): Promise<any> => {
	const { page, limit, uid } = req.params;
	try {
		const userScheduleList = await ScheduleModel.find({ created_by: uid })
			.populate("visitor_id")
			.populate("receiver_id")
			.populate("created_by")
			.populate("property_object_id")
			.sort({ createdAt: -1 })
			.lean();

		const result = await advancedFilterPaginate(userScheduleList as any, {
			page: parseInt(page),
			limit: parseInt(limit)
		});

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
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const deleteAccountByEmail = async (req: Request, res: Response): Promise<any> => {
	try {
		const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim() : "";
		if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "Please provide a valid email address"
			});
		}

		const emailRegex = new RegExp(`^${rawEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
		const member = await MemberModel.findOneAndUpdate(
			{ email: emailRegex, is_active: { $ne: false } },
			{ $set: { is_active: false, fcm_token: null } },
			{ new: true }
		).lean();

		if (!member) {
			return res.status(StatusCodes.NOT_FOUND).json({
				success: false,
				message: "Account not found"
			});
		}

		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Account deleted successfully"
		});
	} catch (error) {
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: "Failed to delete account",
			error: error instanceof Error ? error.message : String(error)
		});
	}
};

export const changePassword = async (req: Request, res: Response): Promise<any> => {
	try {
		const { role, current_password, new_password } = req.body;
		const userEmail = req.user?.email;
		const targetRole = String(role || req.user?.role || "")
			.trim()
			.toUpperCase();

		if (!userEmail) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				success: false,
				message: "Unauthorized"
			});
		}

		if (!targetRole || !current_password || !new_password) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "role, current_password, and new_password are required"
			});
		}

		if (req.user?.role && targetRole !== String(req.user.role).trim().toUpperCase()) {
			return res.status(StatusCodes.FORBIDDEN).json({
				success: false,
				message: "Role mismatch for authenticated user"
			});
		}

		let model: Model<any>;
		if (targetRole === ROLES.super_admin || targetRole === ROLES.admin) {
			model = GroupOwnerModel;
		} else if (
			targetRole === ROLES.landlord ||
			targetRole === ROLES.tenant ||
			targetRole === ROLES.property_manager
		) {
			model = MemberModel;
		} else {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: MESSAGE.custom("Unauthorised Role!")
			});
		}

		const user = await model.findOne({ email: userEmail, role: targetRole });
		if (!user) {
			return res.status(StatusCodes.NOT_FOUND).json({
				success: false,
				message: "User not found"
			});
		}

		const isMatch = await service.auth.comparePassword(String(current_password), user.password ?? "");
		if (!isMatch) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				success: false,
				message: "Current password is incorrect"
			});
		}

		const hashedPassword = await service.auth.hashPassword(String(new_password));
		await model.findByIdAndUpdate(user._id, { $set: { password: hashedPassword } });

		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Password updated successfully"
		});
	} catch (error) {
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: "Failed to update password",
			error: error instanceof Error ? error.message : String(error)
		});
	}
};

export const getProfile = async (req: Request, res: Response): Promise<any> => {
	try {
		let role = req.user.role;
		let model: Model<any>,
			jwtPayload = {};
		// console.log(req.user);

		if (role === ROLES.super_admin || role === ROLES.admin) {
			model = GroupOwnerModel;
		} else if (role === ROLES.landlord || role === ROLES.tenant || role === ROLES.property_manager) {
			model = MemberModel;
		} else if (role === ROLES.guest) {
			return res.status(StatusCodes.OK).json({
				message: MESSAGE.get.succ,
				result: req.user
			});
		} else {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom("Unauthorised Role!")
			});
		}
		const userDetails = await model.findOne({
			email: req.user.email
		});

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: {
				userDetails
			}
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Login Unsuccessful!"),
			error
		});
	}
};

export const updateProfile = async (req: Request, res: Response): Promise<any> => {
	try {
		const {
			first_name,
			middle_name,
			last_name,
			gender,
			address_line_1,
			address_line_2,
			city,
			state,
			country,
			zip,
			date_of_birth,
			contact_label,
			phone_number,
			phone_extension
		} = req.body;

		const userDetails = await getDetailsByEmail(req.user.email);

		if (!userDetails) {
			return res.status(404).json({ message: "User not found" });
		}

		let model: Model<any>;
		if (userDetails.role === ROLES.super_admin || userDetails.role === ROLES.admin) {
			model = GroupOwnerModel;
		} else if (
			userDetails.role === ROLES.landlord ||
			userDetails.role === ROLES.tenant ||
			userDetails.role === ROLES.property_manager
		) {
			model = MemberModel;
		} else {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom("Unauthorised Role!")
			});
		}

		if (req.files) {
			console.log("req.files", req.files);
		}

		const userUpdateInstanse: Record<string, unknown> = {
			first_name,
			middle_name,
			last_name,
			gender,
			address_line_1,
			address_line_2,
			city,
			state,
			country,
			zip,
			date_of_birth,
			contact_label,
			phone_number,
			phone_extension
		};
		// company details only exist on members; they were sent by the profile form but silently dropped
		if (model === MemberModel && req.body.company_details && typeof req.body.company_details === "object") {
			userUpdateInstanse.company_details = req.body.company_details;
		}

		const updatedUser = await model
			.findByIdAndUpdate({ _id: userDetails?._id }, { $set: userUpdateInstanse }, { new: true })
			.select("-password -otp");

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: updatedUser
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Login Unsuccessful!"),
			error
		});
	}
};

export const updateProfileImage = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = await getDetailsByEmail(req.user.email);

		if (!userDetails) {
			return res.status(404).json({ message: "User not found" });
		}
		let model: Model<any>;
		if (userDetails.role === ROLES.super_admin || userDetails.role === ROLES.admin) {
			model = GroupOwnerModel;
		} else if (
			userDetails.role === ROLES.landlord ||
			userDetails.role === ROLES.tenant ||
			userDetails.role === ROLES.property_manager
		) {
			model = MemberModel;
		} else {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom("Unauthorised Role!")
			});
		}

		const uploadedImagesPromises =
			req.files && "profileImages" in req.files
				? (req.files.profileImages as Express.Multer.File[]).map(async (file) => {
						const peofileImageUpdate = await uploadImageToS3Service("profile_images", file);
						return peofileImageUpdate;
					})
				: [];

		const [profileImageUpdate] = await Promise.all(uploadedImagesPromises);

		const updatedUser = await model
			.findOneAndUpdate(
				{ _id: userDetails._id },
				{
					profile_image: profileImageUpdate
				}
			)
			.lean();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: updatedUser
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Login Unsuccessful!"),
			error
		});
	}
};

export const deleteUser = async (req: Request, res: Response): Promise<any> => {
	try {
		const { email } = req.body;

		let user = await GroupOwnerModel.findOne({ email });
		if (!user) {
			user = await MemberModel.findOne({ email });
		}
		if (!user) {
			return res.status(404).json({ message: "User not found" });
		}
		let model: Model<any> | null = null;
		const role = user.role;
		if (role === ROLES.super_admin || role === ROLES.admin) {
			model = GroupOwnerModel;
		} else if (role === ROLES.landlord || role === ROLES.tenant || role === ROLES.property_manager) {
			model = MemberModel;
		} else {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom("Unauthorised Role!")
			});
		}
		const deletedUser = model ? await model.findByIdAndDelete(user._id) : null;
		if (!deletedUser) return res.status(404).json({ message: "Something went wrong" });

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.custom("Deleted successfully!")
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Something went wrong!"),
			error
		});
	}
};

export const getPmOnboardingStatus = async (req: Request, res: Response): Promise<any> => {
	try {
		const email = req.user?.email;
		if (!email) {
			return res.status(StatusCodes.UNAUTHORIZED).json({ success: false, message: "Unauthorized" });
		}

		const member = await MemberModel.findOne({ email, role: ROLES.property_manager })
			.select("-password -otp")
			.lean();

		if (!member) {
			return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Property manager not found" });
		}

		return res.status(StatusCodes.OK).json({
			success: true,
			result: member
		});
	} catch (error: any) {
		console.error("Error fetching PM onboarding status:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: error?.message || "Failed to fetch onboarding status"
		});
	}
};

export const submitPmVerification = async (req: Request, res: Response): Promise<any> => {
	try {
		const email = req.user?.email;
		if (!email) {
			return res.status(StatusCodes.UNAUTHORIZED).json({ success: false, message: "Unauthorized" });
		}

		const {
			state_or_territory,
			professional_category,
			licence_number,
			legal_name_on_register,
			agency_trading_name_and_abn,
			consent_to_register_check
		} = req.body;

		if (
			!state_or_territory?.trim() ||
			!professional_category?.trim() ||
			!licence_number?.trim() ||
			!legal_name_on_register?.trim() ||
			!agency_trading_name_and_abn?.trim()
		) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "All agency and registration details are required"
			});
		}

		if (!consent_to_register_check) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "You must consent to the register check before submitting"
			});
		}

		const updated = await MemberModel.findOneAndUpdate(
			{ email, role: ROLES.property_manager },
			{
				$set: {
					"professional_verification.status": "SUBMITTED",
					"professional_verification.state_or_territory": state_or_territory.trim(),
					"professional_verification.professional_category": professional_category.trim(),
					"professional_verification.licence_number": licence_number.trim(),
					"professional_verification.legal_name_on_register": legal_name_on_register.trim(),
					"professional_verification.agency_trading_name_and_abn": agency_trading_name_and_abn.trim(),
					"professional_verification.consent_to_register_check": true,
					"professional_verification.submitted_at": new Date(),
					"professional_verification.rejection_reason": null
				}
			},
			{ new: true }
		)
			.select("-password -otp")
			.lean();

		if (!updated) {
			return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Property manager not found" });
		}

		try {
			const admins = await GroupOwnerModel.find({}, { _id: 1 }).lean();
			const adminIds = admins.map((a: any) => a._id).filter(Boolean);
			if (adminIds.length > 0) {
				const pmName =
					[updated.first_name, updated.last_name].filter(Boolean).join(" ").trim() ||
					updated.email ||
					"A property manager";
				await notifyUsers({
					userIds: adminIds,
					title: "New Agency Verification Request",
					message: `${pmName} submitted a Property Manager verification request.`,
					clickUrl: "/member/property-manager",
					data: {
						type: "PM_VERIFICATION_SUBMITTED",
						memberId: String(updated._id)
					}
				});
			}
		} catch (notifErr) {
			console.warn("PM verification submit notification failed:", notifErr);
		}

		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Professional account request submitted for administrator approval",
			result: updated
		});
	} catch (error: any) {
		console.error("Error submitting PM verification:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: error?.message || "Failed to submit verification request"
		});
	}
};

export const completePmOnboardingSetup = async (req: Request, res: Response): Promise<any> => {
	try {
		const email = req.user?.email;
		if (!email) {
			return res.status(StatusCodes.UNAUTHORIZED).json({ success: false, message: "Unauthorized" });
		}

		const member = await MemberModel.findOne({ email, role: ROLES.property_manager }).lean();
		if (!member) {
			return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Property manager not found" });
		}

		if (member?.professional_verification?.status !== "APPROVED") {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "Administrator approval is required before completing onboarding"
			});
		}

		if (!member.is_subscribe) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "An active subscription plan is required before completing onboarding"
			});
		}

		const teamInvites: string[] = Array.isArray(req.body?.team_invites)
			? req.body.team_invites.map((s: any) => String(s).trim()).filter(Boolean)
			: [];
		const listingFeedUrl: string | null = req.body?.listing_feed_url
			? String(req.body.listing_feed_url).trim()
			: null;

		const updated = await MemberModel.findByIdAndUpdate(
			member._id,
			{
				$set: {
					onboarding_completed: true,
					"professional_verification.team_invites": teamInvites,
					"professional_verification.listing_feed_url": listingFeedUrl
				}
			},
			{ new: true }
		)
			.select("-password -otp")
			.lean();

		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Onboarding completed! Your Property Manager workspace is now unlocked.",
			result: updated
		});
	} catch (error: any) {
		console.error("Error completing PM onboarding:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: error?.message || "Failed to complete onboarding"
		});
	}
};

export const reviewPmVerification = async (req: Request, res: Response): Promise<any> => {
	try {
		const uid = String(req.params.uid || "");
		const status = String(req.body?.status || "").toUpperCase();
		const rejectionReason = String(req.body?.rejection_reason || "").trim();

		if (!mongoose.Types.ObjectId.isValid(uid)) {
			return res.status(StatusCodes.BAD_REQUEST).json({ success: false, message: "Invalid member ID" });
		}

		if (!["APPROVED", "REJECTED"].includes(status)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "Status must be APPROVED or REJECTED"
			});
		}

		if (status === "REJECTED" && !rejectionReason) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "Rejection reason is required when rejecting a property manager"
			});
		}

		const updateSet: Record<string, any> = {
			"professional_verification.status": status,
			"professional_verification.reviewed_at": new Date(),
			"professional_verification.rejection_reason": status === "REJECTED" ? rejectionReason : null
		};
		if (status === "APPROVED") {
			updateSet.is_active = true;
		}

		const updated = await MemberModel.findOneAndUpdate(
			{ _id: uid, role: ROLES.property_manager },
			{ $set: updateSet },
			{ new: true }
		)
			.select("-password -otp")
			.lean();

		if (!updated) {
			return res.status(StatusCodes.NOT_FOUND).json({
				success: false,
				message: "Property manager not found"
			});
		}

		try {
			await notifyUsers({
				userIds: [updated._id],
				title:
					status === "APPROVED" ? "Professional Account Approved" : "Professional Account Request Rejected",
				message:
					status === "APPROVED"
						? "Your agency verification has been approved! Please go to Account verification to choose your plan and complete setup."
						: `Your agency verification request was rejected. Reason: ${rejectionReason}. Please update your details and resubmit.`,
				clickUrl: "/account-verification",
				data: {
					type: "PM_VERIFICATION",
					status
				}
			});
		} catch (notifErr) {
			console.warn("PM verification notification failed:", notifErr);
		}

		return res.status(StatusCodes.OK).json({
			success: true,
			message: `Property manager verification ${status.toLowerCase()} successfully`,
			result: updated
		});
	} catch (error: any) {
		console.error("Error reviewing PM verification:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: error?.message || "Failed to review property manager verification"
		});
	}
};

export const getPmAgentboxFeeds = async (req: Request, res: Response): Promise<any> => {
	try {
		const email = req.user?.email;
		if (!email) {
			return res.status(StatusCodes.UNAUTHORIZED).json({ success: false, message: "Unauthorized" });
		}

		const member = await MemberModel.findOne({ email, role: ROLES.property_manager })
			.select("professional_verification is_subscribe onboarding_completed")
			.lean();

		if (!member) {
			return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Property manager not found" });
		}

		return res.status(StatusCodes.OK).json({
			success: true,
			result: {
				verification_status: member?.professional_verification?.status || "NOT_SUBMITTED",
				feeds: member?.professional_verification?.agentbox_feeds || []
			}
		});
	} catch (error: any) {
		console.error("Error fetching Agentbox feeds:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: error?.message || "Failed to fetch Agentbox feeds"
		});
	}
};

export const linkPmAgentboxFeed = async (req: Request, res: Response): Promise<any> => {
	try {
		const email = req.user?.email;
		if (!email) {
			return res.status(StatusCodes.UNAUTHORIZED).json({ success: false, message: "Unauthorized" });
		}

		const officeName = String(req.body?.office_name || "").trim();
		const agentId = String(req.body?.agent_id || "")
			.trim()
			.toUpperCase();

		if (!officeName) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "Office name is required"
			});
		}

		if (!/^[A-Z0-9]{6}$/.test(agentId)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "Agentbox Agent ID must be 6 letters/characters (e.g. HRBPRP)"
			});
		}

		const member = await MemberModel.findOne({ email, role: ROLES.property_manager }).lean();
		if (!member) {
			return res.status(StatusCodes.NOT_FOUND).json({ success: false, message: "Property manager not found" });
		}

		if (member?.professional_verification?.status !== "APPROVED") {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "Available once your Agency Account is approved."
			});
		}

		const existingFeeds: any[] = member?.professional_verification?.agentbox_feeds || [];
		if (existingFeeds.some((f) => String(f?.agent_id).toUpperCase() === agentId)) {
			return res.status(StatusCodes.CONFLICT).json({
				success: false,
				message: `Agent ID ${agentId} is already linked`
			});
		}

		const newFeed = {
			office_name: officeName,
			agent_id: agentId,
			status: "Waiting for first feed",
			last_file: null,
			live_listings: 0,
			needs_attention: 0,
			note: null,
			created_at: new Date()
		};

		const updated = await MemberModel.findByIdAndUpdate(
			member._id,
			{
				$push: {
					"professional_verification.agentbox_feeds": newFeed
				}
			},
			{ new: true }
		)
			.select("professional_verification")
			.lean();

		return res.status(StatusCodes.CREATED).json({
			success: true,
			message: "Agentbox office linked. Waiting for first feed.",
			result: updated?.professional_verification?.agentbox_feeds || []
		});
	} catch (error: any) {
		console.error("Error linking Agentbox feed:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: error?.message || "Failed to link Agentbox office"
		});
	}
};
