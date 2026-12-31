import Joi from "joi";
import { AUSTRALIAN_STATES, PRELAUNCH_ROLES } from "../../../../model/schemaDefiniton/marketing/prelaunch.schema";

export const prelaunchWaitlistValidator = Joi.object({
	role: Joi.string()
		.valid(...PRELAUNCH_ROLES)
		.required()
		.messages({
			"any.only": "Role must be one of renter, landlord, or agent.",
			"any.required": "Please select your role."
		}),
	first_name: Joi.string().trim().min(1).max(80).required().messages({
		"string.empty": "Please enter your first name.",
		"any.required": "Please enter your first name."
	}),
	email: Joi.string().trim().lowercase().email().max(160).required().messages({
		"string.email": "Please enter a valid email address.",
		"string.empty": "Please enter your email address.",
		"any.required": "Please enter your email address."
	}),
	suburb: Joi.string().trim().min(1).max(120).required().messages({
		"string.empty": "Please tell us your preferred suburb.",
		"any.required": "Please tell us your preferred suburb."
	}),
	state: Joi.string()
		.uppercase()
		.valid(...AUSTRALIAN_STATES)
		.required()
		.messages({
			"any.only": "Please select a valid Australian state or territory.",
			"any.required": "Please select your state or territory."
		}),
	agreed_to_privacy: Joi.boolean().valid(true).required().messages({
		"any.only": "Please agree to the Privacy Policy to join the waitlist.",
		"any.required": "Please agree to the Privacy Policy to join the waitlist."
	}),
	source: Joi.string().trim().max(80).optional()
});
