import Joi from "joi";
import { ROLES } from "../../../../../constants/roles/roles";

export const loginValidator = Joi.object({
	role: Joi.string().required().valid(ROLES.super_admin, ROLES.admin, ROLES.guest, ROLES.property_manager, ROLES.tenant, ROLES.landlord),
	guset_token: Joi.string().when('role', {
		is: ROLES.guest,
		then: Joi.string().required(),
		otherwise: Joi.string().optional()
	}),
	user_id: Joi.string().when('role', {
		is: ROLES.guest,
		then: Joi.string().optional(),
		otherwise: Joi.string().required()
	}),
	password: Joi.string().when('role', {
		is: ROLES.guest,
		then: Joi.string().optional(),
		otherwise: Joi.string().required()
	}),
	devices_token: Joi.string().allow(null, "").optional(),
	fcm_token: Joi.string().allow(null, "").optional(),
	fcmToken: Joi.string().allow(null, "").optional()
});
