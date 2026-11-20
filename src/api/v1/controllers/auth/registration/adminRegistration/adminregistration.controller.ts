import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../../../constants/message";
import service from "../../../../../../services";
import GroupOwnerModel from "../../../../../../model/models/usersManagmentModel/groupOwner.model";
import { ROLES } from "../../../../../../constants/roles/roles";

export const adminRegistration = async (req: Request, res: Response): Promise<any> => {
	try {
		const {
			first_name,
			middle_name,
			last_name,
			user_name,
			password,
			email,
			gender,
			address_line_1,
			address_line_2,
			city,
			state,
			country,
			zip,
			contact_label,
			phone_number,
			phone_extension
		} = req.body;
		// Only a pending invite created by the group owner can be completed here,
		// never an existing (super) admin account.
		const pendingInvite = await GroupOwnerModel.findOne({ email: String(email), role: ROLES.admin, is_registered: false });

		if (!pendingInvite) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom("Email Not Registered! Contact to the Group Owner")
			});
		}

		const OTP_VERIFIED_WINDOW_MS = 10 * 60 * 1000;
		const verifiedAt = pendingInvite.otp_verified_at ? new Date(pendingInvite.otp_verified_at).getTime() : 0;
		if (!verifiedAt || Date.now() - verifiedAt > OTP_VERIFIED_WINDOW_MS) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				message: MESSAGE.custom("OTP verification required before registration!")
			});
		}

		if (await service.auth.isDuplicateValueCheckService(GroupOwnerModel, "phone_number", phone_number)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom(`Duplicate Phone Number! ${phone_number} already exists!`)
			});
		}

		const user = await GroupOwnerModel.findOneAndUpdate(
			{ _id: pendingInvite._id },
			{
				role: ROLES.admin,
				first_name,
				middle_name,
				last_name,
				user_name,
				password: await service.auth.hashPassword(password),
				email,
				gender,
				address_line_1,
				address_line_2,
				city,
				state,
				country,
				zip,
				contact_label,
				phone_number,
				phone_extension,
				is_registered: true,
				otp_verified_at: null
			},
			{ new: true, runValidators: true }
		).select("-password -otp");

		return res.status(StatusCodes.CREATED).json({
			message: MESSAGE.custom("Registration Successful!"),
			user: user // Return relevant user info
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Registration Unsuccessful!"),
			error
		});
	}
};

export const addAdmin = async (req: Request, res: Response): Promise<any> => {
	try {
		const { first_name, middle_name, last_name, password = "password@123456_$%^&", email } = req.body;
		if (await service.auth.isDuplicateGroupOwnerEmailService(GroupOwnerModel, email)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom(`Duplicate Email! ${email} already exists!`)
			});
		}
		const role = "ADMIN";
		const is_registered = false;

		const user = new GroupOwnerModel({
			role,
			first_name,
			middle_name,
			last_name,
			password: await service.auth.hashPassword(password),
			email,
			is_registered
		});

		await user.save();

		return res.status(StatusCodes.CREATED).json({
			message: MESSAGE.custom("Registration Successful!"),
			user: user // Return relevant user info
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Registration Unsuccessful!"),
			error
		});
	}
};
