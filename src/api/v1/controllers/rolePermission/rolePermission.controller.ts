import { Request, Response } from "express";
import RolePermissionModel from "../../../../model/models/service/rolePermission/rolePermission.model";
import mongoose from "mongoose";
import { ROLES } from "../../../../constants/roles/roles";

export const createRole = async (req: Request, res: Response): Promise<any> => {
	try {
		let { user_id, role, role_description, access } = req.body;

		if (role !== ROLES.admin) {
			return res.status(400).json({
				success: false,
				message: "Only admin role is allowed"
			});
		}
		console.log("access", access);

		// Final validation
		if (!Array.isArray(access)) {
			return res.status(400).json({
				success: false,
				message: "access must be an array of permission objects",
			});
		}

		const result = await RolePermissionModel.findOneAndUpdate(
			{ user_id },
			{ $set: { role, role_description, access } },
			{ new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true, returnOriginal: false }
		);

		return res.status(200).json({
			success: true,
			message: "Role permission saved",
			data: result,
		});

	} catch (err: any) {
		return res.status(500).json({
			success: false,
			message: err?.message || "Internal server error",
		});
	}
};
// list role wise

export const listUserWisePermission = async (req: Request, res: Response): Promise<any> => {
	try {
		const { user_id } = req.params;
		const result = await RolePermissionModel.findOne({ user_id });
		return res.status(200).json({
			success: true,
			message: "User permission list",
			data: result,
		});
	} catch (err: any) {
		return res.status(500).json({
			success: false,
			message: err?.message || "Internal server error",
		});
	}
};
export const listRoleWisePermission = async (req: Request, res: Response): Promise<any> => {
	try {
		const { role } = req.params;
		//lowercase to uppercase
		const roles = role?.toUpperCase();
		const result = await RolePermissionModel.findOne({ role: roles });
		return res.status(200).json({
			success: true,
			message: "Role permission list",
			data: result,
		});
	} catch (err: any) {
		return res.status(500).json({
			success: false,
			message: err?.message || "Internal server error",
		});
	}
};

export const createUserWisePermission = async (req: Request, res: Response): Promise<any> => {
	try {
		let { user_id, role, role_description, access } = req.body;

		if (role !== ROLES.admin) {
			return res.status(400).json({
				success: false,
				message: "Only admin role is allowed"
			});
		}
		console.log("access", access);

		// Final validation
		if (!Array.isArray(access)) {
			return res.status(400).json({
				success: false,
				message: "access must be an array of permission objects",
			});
		}

		const result = await RolePermissionModel.findOneAndUpdate(
			{ user_id },
			{ $set: { role, role_description, access } },
			{ new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true, returnOriginal: false }
		);

		return res.status(200).json({
			success: true,
			message: "Role permission saved",
			data: result,
		});

	} catch (err: any) {
		return res.status(500).json({
			success: false,
			message: err?.message || "Internal server error",
		});
	}
};
