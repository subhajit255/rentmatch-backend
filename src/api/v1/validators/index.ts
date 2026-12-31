import { loginValidator } from "./auth/login/login.validator";
import {
	superAdminregistrationValidator,
	registrationValidator,
	memberRegistrationValidator,
	emailVerificationValidator,
	changePasswordValidator,
	adminEntryValidator, checkDashboardDetailsValidation
} from "./auth/registration/registration.validator";
import { subscriptionValidator } from "./subscription/subscription.validator";
import { memberSubscriptionValidator } from "./member/subscription/memberSubscription.validator";
import { userValidator } from "./user/user.validator";

import { contactUsValidator } from "./markiting/markiting.validator";
import { prelaunchWaitlistValidator } from "./markiting/prelaunch.validator";
import { create } from "axios";
import { createPropertyValidator, updatePropertyValidator } from "./property/property.validator";

export const validators = {
	loginValidator,
	superAdminregistrationValidator,
	registrationValidator,
	memberRegistrationValidator,
	emailVerificationValidator,
	changePasswordValidator,
	subscriptionValidator,
	memberSubscriptionValidator,
	userValidator,
	adminEntryValidator,

	property: {
		createPropertyValidator,
		updatePropertyValidator
	},

	// cms
	contactUsValidator,
	prelaunchWaitlistValidator,
	checkDashboardDetailsValidation

};
