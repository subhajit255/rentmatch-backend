import { allow } from "joi";
import app from "../../app";

export const EMPLOYEE_STATUS = {
	active: "ACTIVE",
	inactive: "INACTIVE"
};

export const STATUS = {
	pending: "PENDING",
	active: "ACTIVE",
	inactive: "INACTIVE",
	cancelled: "CANCELLED",
	closed: "CLOSED"
};

export const PROPERTY_STATUS = {
	pending: "PENDING",
	approved: "APPROVED",
	rejected: "REJECTED",
	cancelled: "CANCELLED"
}
export const REQUEST_STATUS = {
	pending: "PENDING",
	accepted: "ACCEPTED",
	rejected: "REJECTED",
	cancelled: "CANCELLED",
	rescheduled: "RESCHEDULED",
	visited: "VISITED"
}
export const PROPERTY_POST_STATUS = {
	pending: "PENDING",
	approved: "APPROVED",
	rejected: "REJECTED",
	cancelled: "CANCELLED"
}
export const PROPERTY_REQUEST_STATUS = {
	pending: "PENDING",
	approved: "APPROVED",
	rejected: "REJECTED",
	cancelled: "CANCELLED"
}

export const SUBSCRIPTION_STATUS = {
	pending: "PENDING",
	approved: "APPROVED",
	rejected: "REJECTED",
	cancelled: "CANCELLED"
};
export const TRANSACTION_STATUS = {
	pending: "PENDING",
	success: "SUCCESS",
	cancel: "CANCEL"
};
export const TRANSACTION_TYPE = {
	credited: "CREDITED",
	debited: "DEBITED"
};


export const NOTIFICATION_STATUS = {
	read: "READ",
	unread: "UNREAD",
	all: "ALL"
}
export const PAYMENT_STATUS = {
	pending: "PENDING",
	paid: "PAID",
	unpaid: "UNPAID",
	failed: "FAILED"
}

export const MEMBER_STATUS = {
	pending: "PENDING",
	approved: "APPROVED",
	rejected: "REJECTED"
}

export const PATES_STATUS = {
	allowed: "ALLOWED",
	not_allowed: "NOT_ALLOWED",
	denied: "DENIED",
	case_by_case: "CASE_BY_CASE"
}

export const SUBSCRIPTION_ROLE_TYPE = {
	property_owner: "PROPERTY OWNER",
	landlord: "LANDLORD",
	property_manager: "PROPERTY MANAGER"
}

export const CYCLES_FOR_SUBSCRIPTION = {
	weekly: "WEEKLY",
	fortnightly: "FORTNIGHTLY",
	monthly: "MONTHLY",
	quarterly: "QUARTERLY",
	half_yearly: "HALF_YEARLY",
	yearly: "YEARLY"
};


export const POLICY_TYPE = {
	privacy_policy: "PRIVACY_POLICY",
	terms_and_conditions: "TERMS_AND_CONDITIONS",
	support: "SUPPORT"
};



export const PROPERTY_LIFECYCLE_STATUS = {
	submitted: "SUBMITTED",
	approved: "APPROVED",
	rejected: "REJECTED",
	in_progress: "IN_PROGRESS",
	draft: "DRAFT"
};
