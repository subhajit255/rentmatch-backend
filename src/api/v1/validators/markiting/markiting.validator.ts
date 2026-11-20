import Joi from "joi";

export const contactUsValidator = Joi.object({
	name: Joi.string().required(),
	email: Joi.string().email().required(),
	phone: Joi.string()
		.pattern(/^[0-9]+$/)
		.required(),
	description: Joi.string().required()
});
