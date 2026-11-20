import { Request, Response, NextFunction } from "express";
import { StatusCodes } from "http-status-codes";
import jwt from "jsonwebtoken";
import { MESSAGE } from "../../constants/message";
import { ROLES } from "../../constants/roles/roles";
import employeeModel from "../../model/models/usersManagmentModel/member.model";

const tenantAuth = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
	try {
		if (!req.headers.authorization) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				message: MESSAGE.custom("Access denied. No token provided")
			});
		}

		const token = req.headers.authorization.replace("Bearer ", "");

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

		if (!(decoded.role === ROLES.tenant)) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				message: MESSAGE.custom("Access denied. Invalid Token!"),
				token: req.header("token")
			});
		}

		req.user = decoded;
		req.user["read_access"] = false;
		req.user["write_access"] = false;

		if (req.user.role === ROLES.tenant) {
			const { _id } = req.user;
			const employeeData = await employeeModel.findOne({
				$and: [{ email: String(req.user.email) }, { role: ROLES.tenant }]
			});
			req.user.info = employeeData;
		}

		// Reject tokens of accounts that were deleted or deactivated after the token was issued
		if (!req.user.info || req.user.info.is_active === false) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				message: MESSAGE.custom("Account disabled or not found!")
			});
		}

		next();
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Invalid Token!"),
			error: error,
			token: req.header("token")
		});
	}
};

export default tenantAuth;
