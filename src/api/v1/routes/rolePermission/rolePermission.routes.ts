
import express, { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import groupOwnerAuth from "../../../../middlewares/auth/groupOwnerAuth.middleware";
import { ROLES } from "../../../../constants/roles/roles";
import {
	createRole,
	createUserWisePermission,
	listRoleWisePermission,
	listUserWisePermission
	// , deleteRole, getRole, getRoles, updateRole
} from "../../controllers/rolePermission/rolePermission.controller";

const router = express.Router();

// Only the super admin may change what admins are allowed to do
const superAdminOnly = (req: Request, res: Response, next: NextFunction): any => {
	if (req.user?.role !== ROLES.super_admin) {
		return res.status(StatusCodes.FORBIDDEN).json({ message: "Only the super admin can change permissions" });
	}
	next();
};

router.route('/add').post(groupOwnerAuth, superAdminOnly, createRole);
router.route('/list/:role?').get(groupOwnerAuth, listRoleWisePermission);
router.route('/user/:user_id').get(groupOwnerAuth, listUserWisePermission);
router.route('/user-wise-permission').post(groupOwnerAuth, superAdminOnly, createUserWisePermission);

module.exports = router;
