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

export const memberList = async (req: Request, res: Response): Promise<any> => {
	let { role, page, limit } = req.params;
	role = role.toUpperCase().replace(/_/g, ' ');
	const payload = {
		page: page,
		limit: limit
	};
	// console.log("role", role);

	let model: Model<any>;
	if (role === ROLES.super_admin || role === ROLES.admin) {
		model = GroupOwnerModel
	} else if (role === ROLES.property_manager || role === ROLES.tenant || role === ROLES.landlord) {
		model = MemberModel
	} else {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Unauthorised Role!")
		});
	}
	try {
		const members = await model.find({ role });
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
				limit,
			},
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
	role = role.toUpperCase().replace(/_/g, ' ');
	let model: Model<any>;
	if (role === ROLES.super_admin || role === ROLES.admin) {
		model = GroupOwnerModel
	} else if (role === ROLES.property_manager || role === ROLES.tenant || role === ROLES.landlord) {
		model = MemberModel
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
					path: 'subscription_id',
					select: 'name price duration' // optimize payload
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
}

export const memberManagementPropertyList = async (req: Request, res: Response): Promise<any> => {
	const { page, limit, uid } = req.params;
	try {
		const propertyList = await PropertyModel.find({ created_by: uid, status: { $ne: "DRAFT" } })
			.populate('created_by')
			.populate('property_details.basic.property_type_id')
			.sort({ createdAt: -1 })
			.lean();
		// console.log("propertyList", propertyList);

		const result = await advancedFilterPaginate(propertyList as any, { page: parseInt(page), limit: parseInt(limit) });

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: result.data,
			pagination: {
				totalItems: result.totalItems,
				totalPages: result.totalPages,
				currentPage: result.currentPage,
				limit,
			},
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
}

export const memberPropertydetails = async (req: Request, res: Response): Promise<any> => {
	const { propertyId } = req.params;
	try {
		const propertyList = await PropertyModel.findById(propertyId)
			.populate('created_by')
			.populate('property_details.basic.property_type_object_id')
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
}
export const memberManagementPostList = async (req: Request, res: Response): Promise<any> => {
	const { page, limit, uid } = req.params;
	try {
		const propertyPostList = await PropatyPostModel.find({ created_by: new mongoose.Types.ObjectId(uid) })
			.populate('created_by')
			.populate('property_type_object_id')
			.sort({ createdAt: -1 })
			.lean();
		const result = await advancedFilterPaginate(propertyPostList as any, { page: parseInt(page), limit: parseInt(limit) });

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: result.data,
			pagination: {
				totalItems: result.totalItems,
				totalPages: result.totalPages,
				currentPage: result.currentPage,
				limit,
			},
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
}

export const memberManagementPostDetails = async (req: Request, res: Response): Promise<any> => {
	const { postId } = req.params;
	try {
		const propertyPostDetails = await PropatyPostModel.findById(postId)
			.populate('created_by')
			.populate('property_type_object_id')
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
}

export const memberManagementChatList = async (req: Request, res: Response): Promise<any> => {
	const userObjectId = new Types.ObjectId(req.params.userObjectId);

	try {
		const chatUsersList = await MessageModel.aggregate([
			{
				$match: {
					$or: [
						{ sender: userObjectId },
						{ receiver: userObjectId }
					]
				}
			},
			{ $sort: { createdAt: -1 } },
			{
				$addFields: {
					chatPartnerId: {
						$cond: [
							{ $eq: ["$sender", userObjectId] },
							"$receiver",
							"$sender"
						]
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
}

export const memberManagementChatDetails = async (req: Request, res: Response): Promise<any> => {
	const { rid, sid } = req.params;

	try {
		const userChatList = await MessageModel.find({
			sender: { $in: [sid, rid] },
			receiver: { $in: [sid, rid] }
		})
			.populate('sender receiver', 'email _id role last_name first_name')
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
}

export const memberManagementScheduleList = async (req: Request, res: Response): Promise<any> => {
	const { page, limit, uid } = req.params;
	try {
		const userScheduleList = await ScheduleModel.find({ created_by: uid })
			.populate('visitor_id')
			.populate('receiver_id')
			.populate('created_by')
			.populate('property_object_id')
			.sort({ createdAt: -1 })
			.lean();

		const result = await advancedFilterPaginate(userScheduleList as any, { page: parseInt(page), limit: parseInt(limit) });

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: result.data,
			pagination: {
				totalItems: result.totalItems,
				totalPages: result.totalPages,
				currentPage: result.currentPage,
				limit,
			},
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		})
	}
}

export const changePassword = async (req: Request, res: Response): Promise<any> => {
	try {
		const { email, old_password, new_password, confirm_password } = req.body;

		const user = await MemberModel.findOne({ email });
		if (!user) {
			return res.status(404).json({ message: "User not found" });
		}
		// Check if the old password is correct
		const oldPassword: string = user.password ?? "";

		const isMatch = await service.auth.comparePassword(old_password, oldPassword);
		// const isMatch = await service.auth.hashPassword(old_password);
		if (!isMatch) {
			return res.status(401).json({ message: "Old password is incorrect" });
		}

		// Check if new passwords match
		if (new_password !== confirm_password) {
			return res.status(400).json({ message: "New passwords do not match" });
		}

		// Update the password
		user.password = await service.auth.hashPassword(new_password); // This will be hashed in the pre-save hook
		await user.save();

		res.json({ message: "Password updated successfully" });
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Login Unsuccessful!"),
			error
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
			model = MemberModel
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
		const { first_name,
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
			phone_extension } = req.body;

		const userDetails = await getDetailsByEmail(req.user.email);

		if (!userDetails) {
			return res.status(404).json({ message: "User not found" });
		}

		let model: Model<any>;
		if (userDetails.role === ROLES.super_admin || userDetails.role === ROLES.admin) {
			model = GroupOwnerModel;
		} else if (userDetails.role === ROLES.landlord || userDetails.role === ROLES.tenant || userDetails.role === ROLES.property_manager) {
			model = MemberModel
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

		const updatedUser = await model.findByIdAndUpdate(
			{ _id: userDetails?._id },
			{ $set: userUpdateInstanse },
			{ new: true }
		).select("-password -otp");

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
		} else if (userDetails.role === ROLES.landlord || userDetails.role === ROLES.tenant || userDetails.role === ROLES.property_manager) {
			model = MemberModel
		} else {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom("Unauthorised Role!")
			});
		}

		const uploadedImagesPromises = (req.files && "profileImages" in req.files)
			? (req.files.profileImages as Express.Multer.File[]).map(async (file) => {

				const peofileImageUpdate = await uploadImageToS3Service('profile_images', file);
				return peofileImageUpdate;
			})
			: [];

		const [profileImageUpdate] = await Promise.all(uploadedImagesPromises);

		const updatedUser = await model.findOneAndUpdate(
			{ _id: userDetails._id },
			{
				profile_image: profileImageUpdate
			}
		).lean();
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
			return res.status(404).json({ message: 'User not found' });
		}
		let model: Model<any> | null = null;
		const role = user.role;
		if (role === ROLES.super_admin || role === ROLES.admin) {
			model = GroupOwnerModel;
		} else if (role === ROLES.landlord || role === ROLES.tenant || role === ROLES.property_manager) {
			model = MemberModel
		} else {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom("Unauthorised Role!")
			});
		}
		const deletedUser = (model) ? await model.findByIdAndDelete(user._id) : null;
		if (!deletedUser) return res.status(404).json({ message: 'Something went wrong' });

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

