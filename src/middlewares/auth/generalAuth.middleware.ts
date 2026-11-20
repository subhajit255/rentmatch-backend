import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import jwt from "jsonwebtoken";
import { Model } from "mongoose";
import { MESSAGE } from "../../constants/message";
import { ROLES } from "../../constants/roles/roles";
import groupOwnerModel from "../../model/models/usersManagmentModel/groupOwner.model";
import memberModel from "../../model/models/usersManagmentModel/member.model";

export const generalAuth = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		if (!req.headers.authorization) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				message: MESSAGE.custom("Access denied. No token provided")
			});
		}

		const token = req.headers.authorization.replace("Bearer ", "");

		// console.log("get-token", token);

		if (!token) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				message: MESSAGE.custom("Access denied. No token provided")
			});
		}

		if (!process.env.JWT_KEY) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom("Token not found")
			});
		}

		const decoded = jwt.verify(token, process.env.JWT_KEY) as Record<string, unknown>;

		// console.log("decodeddecodeddecodeddecoded", decoded);

		if (!(decoded.role === ROLES.super_admin || decoded.role === ROLES.admin || decoded.role === ROLES.property_manager || decoded.role === ROLES.tenant || decoded.role === ROLES.landlord || decoded.role === ROLES.guest)) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				message: MESSAGE.custom("Access denied. Invalid Token!"),
				token: req.header("token")
			});
		}

		req.user = decoded; // setting a property of the request object with decoded string. It will be used to be validated against the valid user or member details
		req.user["read_access"] = false;
		req.user["write_access"] = false;
		// so userData or memberData contains _id, user_name, SSN and date_of_birth packed in JWT created in member login route.
		if (req.user.role === ROLES.super_admin) {
			const { _id } = req.user;
			//const filter = { _id }
			req.user.write_access = req.user.read_access = true;
			const data = await groupOwnerModel.findOne({
				$and: [{ email: String(req.user.email) }, { role: ROLES.super_admin }]
			});
			req.user.info = data;

		} else if (req.user.role === ROLES.admin) {
			const { _id } = req.user;
			//const filter = { _id }
			const data = await groupOwnerModel.findOne({
				$and: [{ email: String(req.user.email) }, { role: ROLES.admin }]
			});
			req.user.info = data;

		} else if (req.user.role === ROLES.landlord) {
			const { _id } = req.user;
			const data = await memberModel.findOne({
				$and: [{ email: String(req.user.email) }, { role: ROLES.landlord }]
			});
			req.user.info = data;

		} else if (req.user.role === ROLES.property_manager) {
			const { _id } = req.user;
			const data = await memberModel.findOne({
				$and: [{ email: String(req.user.email) }, { role: ROLES.property_manager }]
			});
			req.user.info = data;

		} else if (req.user.role === ROLES.tenant) {
			const { _id } = req.user;
			const data = await memberModel.findOne({
				$and: [{ email: String(req.user.email) }, { role: ROLES.tenant }]
			});
			req.user.info = data;

		} else if (req.user.role === ROLES.guest) {
			// ✅ guest valid token case
			req.user.info = {
				role: ROLES.guest,
				guest_token: token,
				read_access: false,
				write_access: false,
			};
		}

		// Reject tokens of accounts that were deleted or deactivated after the token was issued
		if (req.user.role !== ROLES.guest && (!req.user.info || req.user.info.is_active === false)) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				message: MESSAGE.custom("Account disabled or not found!")
			});
		}

		return next();

	} catch (error) {
		// console.log("error", error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Invalid Token!"),
			error: error,
			token: req.header("token")
		});
	}
};

export default generalAuth;
