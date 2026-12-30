import { Schema } from "mongoose";
import { GENERAL_SCHEMA_OPTIONS } from "../../../constants/model/schemaOption";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { IMember } from "../../../@types/interfaces/member.interface";
import { ROLES } from "../../../constants/roles/roles";
import { GENDER } from "../../../constants/gender/gender";
import { CONTACT_LABEL } from "../../../constants/contactLabel/contactLabel";
import { COUNTRY } from "../../../constants/country/employeeCountry";
import { EMPLOYEE_STATUS } from "../../../constants/status/status";

const memberSchema: Schema<IMember> = new Schema<IMember>(
	{
		member_id: SCHEMA_DEFINITION_PROPERTY.optionalNullString, // Auto generated for workers and adminstrator member
		first_name: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			trim: true,
			maxlength: [50, "First Name cannot be more than 50 characters"]
		},
		middle_name: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		last_name: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			trim: true,
			maxlength: [50, "First Name cannot be more than 50 characters"]
		},
		date_of_birth: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		gender: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			enum: [GENDER.male, GENDER.female, GENDER.others, null]
		},
		otp: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		expiresAt: SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
		otp_verified_at: SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
		phone_extension: SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
		phone_number: SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
		email: SCHEMA_DEFINITION_PROPERTY.requiredString,
		user_name: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		password: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		role: { ...SCHEMA_DEFINITION_PROPERTY.requiredString, enum: [ROLES.property_manager, ROLES.landlord, ROLES.tenant] },
		address_line_1: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		address_line_2: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		city: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		state: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		zip: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		devices_token: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		profile_image: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		is_active: {
			...SCHEMA_DEFINITION_PROPERTY.requiredBoolean,
			default: true
		},
		is_verified: {
			...SCHEMA_DEFINITION_PROPERTY.requiredBoolean,
			default: false
		},
		is_subscribe: {
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},
		onboarding_completed: {
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},
		professional_verification: {
			status: {
				...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
				enum: ["NOT_SUBMITTED", "SUBMITTED", "APPROVED", "REJECTED", null],
				default: "NOT_SUBMITTED"
			},
			state_or_territory: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			professional_category: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			licence_number: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			legal_name_on_register: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			agency_trading_name_and_abn: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			consent_to_register_check: {
				...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
				default: false
			},
			submitted_at: SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
			reviewed_at: SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
			rejection_reason: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			team_invites: {
				...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
				default: []
			},
			listing_feed_url: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			agentbox_feeds: {
				...SCHEMA_DEFINITION_PROPERTY.optionalNullArray,
				default: []
			}
		},
		is_registered: {
			...SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
			default: false
		},
		country: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			default: COUNTRY
		},
		contact_label: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			enum: [
				CONTACT_LABEL.business,
				CONTACT_LABEL.home,
				CONTACT_LABEL.mail,
				CONTACT_LABEL.mobile,
				CONTACT_LABEL.other,
				null
			]
		},
		member_status: {
			...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
			enum: [EMPLOYEE_STATUS.active, EMPLOYEE_STATUS.inactive, null]
		},

		date: {
			...SCHEMA_DEFINITION_PROPERTY.requiredDate,
			default: Date.now
		},
		last_login_date: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullDate },
		subscription: {
			super_admin_registration: {
				email: SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
				notification: SCHEMA_DEFINITION_PROPERTY.optionalBoolean
			},
			admin_creation: {
				email: SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
				notification: SCHEMA_DEFINITION_PROPERTY.optionalBoolean
			},
			admin_registration: {
				email: SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
				notification: SCHEMA_DEFINITION_PROPERTY.optionalBoolean
			},
			member_creation: {
				email: SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
				notification: SCHEMA_DEFINITION_PROPERTY.optionalBoolean
			},
			member_profile_updation: {
				email: SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
				notification: SCHEMA_DEFINITION_PROPERTY.optionalBoolean
			}
		},
		company_details: {
			company_name: {
				...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
				trim: true
			},
			company_number: {
				...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
				trim: true
			},
			company_address: {
				...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
				trim: true
			},
			company_email: {
				...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
				trim: true
			},
			company_phone: {
				...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
				trim: true
			}
		},
		fcm_token: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
	},
	{
		...GENERAL_SCHEMA_OPTIONS,
		toJSON: { virtuals: true },
		toObject: { virtuals: true }
	}
);

export default memberSchema;
