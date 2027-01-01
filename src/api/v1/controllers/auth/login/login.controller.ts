import e, { Request, Response } from "express";
import { Model } from "mongoose";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../../constants/message";
import { ROLES } from "../../../../../constants/roles/roles";
import service from "../../../../../services";
import { convertCaseInsensitiveForQuery } from "../../../../../services/auth/auth.service";
import { addMemberActivityLog } from "../../../../../services/activityLog/employeeLog.service";
import {
	employeeActivity,
	employeeActivityLogDescription,
	employeeActivityLogStatus
} from "../../../../../constants/activityLog/activityLog";
import GroupOwnerModel from "../../../../../model/models/usersManagmentModel/groupOwner.model";
import MemberModel from "../../../../../model/models/usersManagmentModel/member.model";
import RolePermissionModel from "../../../../../model/models/service/rolePermission/rolePermission.model";

export const login = async (req: Request, res: Response): Promise<any> => {
	try {
		// checking if user_id is email or user_name
		let model: Model<any>,
			jwtPayload = {};
		let userInstance = null
		let role: string | null = null
		if (req.body.role === ROLES.guest) {
			const guset_token = req.body.guset_token;
			if (process.env.GUEST_SECRET_KEY === guset_token) {
				jwtPayload = { role: ROLES.guest, guset_token: guset_token };
				const token: string = await service.auth.generateJWT(jwtPayload);
				return res.status(StatusCodes.OK).json({
					message: MESSAGE.post.succAuth,
					result: {
						role: ROLES.guest,
						token
					},
				});
			} else {
				return res.status(StatusCodes.UNAUTHORIZED).json({
					message: MESSAGE.custom("Access denied. Invalid Token!"),
					token: req.header("token")
				});
			}
		} else {
			const { user_id, password, fcm_token, fcmToken } = req.body;
			const resolvedFcmToken =
				typeof (fcm_token ?? fcmToken) === "string" && (fcm_token ?? fcmToken).trim()
					? (fcm_token ?? fcmToken).trim()
					: null;
			const query = user_id.includes("@")
				? { email: convertCaseInsensitiveForQuery(user_id) }
				: { user_name: user_id };

			if (req.body.role === ROLES.super_admin || req.body.role === ROLES.admin) {
				model = GroupOwnerModel;

				userInstance = await model.findOne({
					$and: [query, { role: req.body.role }]
				});
				role = userInstance?.role || req.body.role;

			} else {
				model = MemberModel;
				userInstance = await model.findOne(query);
				// console.log("Login query:", JSON.stringify(query));

				if (!userInstance) {
					console.log(`No user found with query ${JSON.stringify(query)}`);
					return res.status(StatusCodes.UNAUTHORIZED).json({
						message: MESSAGE.post.failAuth
					});
				}

				role = userInstance?.role;
				console.log("Role:", role);

				// if (role === ROLES.property_manager && userInstance?.is_approved !== MEMBER_STATUS.approved) {
				//  console.log(`User with role ${role} is not approved`);
				//  return res.status(StatusCodes.UNAUTHORIZED).json({
				//      message: MESSAGE.custom("Authentication Failed!")
				//  });
				// }
			}
			if (!userInstance) {
				return res.status(StatusCodes.UNAUTHORIZED).json({
					message: MESSAGE.custom("Authentication Failed!")
				});
			}

			// Comparing given Password with Actual Password
			const passwordCompare: boolean = await service.auth.comparePassword(password, userInstance?.password);
			// console.log("Password Bcrypt Comparison", passwordCompare);

			if (!passwordCompare) {
				//member Password Incorrect Log
				const memberLoginActivityPayload = {
					role: userInstance.role,
					email: userInstance.email,
					first_name: userInstance.first_name,
					last_name: userInstance.last_name,
					user_name: userInstance.user_name,
					activity: employeeActivity.login,
					status: employeeActivityLogStatus.fail,
					description: employeeActivityLogDescription.password_incorrect
					//activity_initiated_by: user_id
				};
				await addMemberActivityLog(memberLoginActivityPayload);
				return res.status(StatusCodes.UNAUTHORIZED).json({
					message: MESSAGE.custom("Authentication Failed!")
				});
			}

			// Accounts deactivated / deleted must appear as not found on sign in
			if (userInstance.is_active === false) {
				return res.status(StatusCodes.NOT_FOUND).json({
					message: MESSAGE.custom("Account not found")
				});
			}

			const updateFields: Record<string, any> = {
				last_login_date: Date.now()
			};

			// Creating JWT Payload for JWT generation
			if (role === ROLES.super_admin || role === ROLES.admin) {
				if (resolvedFcmToken) {
					updateFields.fcm_token = resolvedFcmToken;
				}
				// Creating JWT payload for Group Owner login
				jwtPayload = {
					//_id: userInstance._id,
					email: userInstance.email,
					role: userInstance.role,
					first_name: userInstance.first_name,
					last_name: userInstance.last_name,
					user_name: userInstance.user_name
				};
			} else if (role === ROLES.property_manager || role === ROLES.landlord || role === ROLES.tenant || role === ROLES.member) {
				updateFields.employee_status = "ACTIVE";
				if (resolvedFcmToken) {
					updateFields.fcm_token = resolvedFcmToken;
				}
				// Creating JWT payload for member login
				jwtPayload = {
					//_id: userInstance._id,
					email: userInstance.email,
					role: userInstance.role,
					first_name: userInstance.first_name,
					last_name: userInstance.last_name,
					user_name: userInstance.user_name
				};
			}
			// Generating JWT
			const token: string = await service.auth.generateJWT(jwtPayload);

			// Updating the database
			// never return the password hash / OTP to the client
			const loginInstance = await model
				.findByIdAndUpdate(userInstance._id, { $set: updateFields }, { new: true })
				.select("-password -otp");
			let rolePermission; // base object

			if (req.body.role === ROLES.admin) {
				const permission = await RolePermissionModel.findOne({
					role: req.body.role,
					user_id: userInstance?._id
				}).lean();
				rolePermission = permission || null
			}
			let result = {
				loginInstance,
				token,
				rolePermission
			}

			if (!loginInstance) {
				if (role === ROLES.property_manager || role === ROLES.landlord || role === ROLES.tenant) {
					//member Unsuccessfull Login Log
					const memberLoginActivityPayload = {
						role: userInstance.role,
						email: userInstance.email,
						first_name: userInstance.first_name,
						last_name: userInstance.last_name,
						user_name: userInstance.user_name,
						activity: employeeActivity.login,
						status: employeeActivityLogStatus.fail,
						description: employeeActivityLogDescription.login_unsuccessful,
						activity_initiated_by: user_id
					};
					await addMemberActivityLog(memberLoginActivityPayload);
				}

				return res.status(StatusCodes.BAD_REQUEST).json({
					message: MESSAGE.none
				});
			}

			//member Successfull Login Log
			if (role === ROLES.property_manager || role === ROLES.landlord || role === ROLES.tenant) {
				const memberLoginActivityPayload = {
					role: userInstance.role,
					email: userInstance.email,
					first_name: userInstance.first_name,
					last_name: userInstance.last_name,
					user_name: userInstance.user_name,
					activity: employeeActivity.login,
					status: employeeActivityLogStatus.pass,
					description: employeeActivityLogDescription.login_successful,
					activity_initiated_by: user_id
				};
				await addMemberActivityLog(memberLoginActivityPayload);
			}

			return res.status(StatusCodes.OK).json({
				message: MESSAGE.post.succAuth,
				result: result,
			});
		}
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Login Unsuccessful!"),
			error
		});
	}
};



