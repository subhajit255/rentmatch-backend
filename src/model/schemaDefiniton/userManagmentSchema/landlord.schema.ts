import { Schema, VirtualTypeOptions } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../constants/model/model.constant";
import { GENERAL_SCHEMA_OPTIONS } from "../../../constants/model/schemaOption";
import { Ilandlord } from "../../../@types/interfaces/landlord.interface";
import { ROLES } from "../../../constants/roles/roles";
import { GENDER } from "../../../constants/gender/gender";

const landlordSchema: Schema<Ilandlord> = new Schema<Ilandlord>(
	{
		name: {
			...SCHEMA_DEFINITION_PROPERTY.requiredString,
			trim: true,
			maxlength: [50, "First Name cannot be more than 50 characters"]
		},
		email: SCHEMA_DEFINITION_PROPERTY.requiredString,
		phone_number: SCHEMA_DEFINITION_PROPERTY.optionalNullNumber,
		password: SCHEMA_DEFINITION_PROPERTY.requiredString,
		is_disabled: SCHEMA_DEFINITION_PROPERTY.optionalBoolean,
		role: { ...SCHEMA_DEFINITION_PROPERTY.requiredString, enum: [ROLES.super_admin, ROLES.admin, ROLES.landlord] },
		gender: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString, enum: [GENDER.male, GENDER.female, GENDER.others] },
		address_line_1: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		address_line_2: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		city: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		state: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		country: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		zip: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		phone_extension: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullNumber, default: 1 },
		is_registered: SCHEMA_DEFINITION_PROPERTY.requiredBoolean,
		is_active: SCHEMA_DEFINITION_PROPERTY.requiredBoolean,
		last_login_date: SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
		created_by: SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
		created_date: { ...SCHEMA_DEFINITION_PROPERTY.requiredDate, default: Date.now },
		devices_token: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		otp: SCHEMA_DEFINITION_PROPERTY.optionalNullString,
		expiresAt: SCHEMA_DEFINITION_PROPERTY.optionalNullDate
	}
);

export default landlordSchema;
