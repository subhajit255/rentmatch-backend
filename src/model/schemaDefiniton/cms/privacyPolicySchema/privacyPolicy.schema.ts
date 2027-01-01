
import { Schema, STATES } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { IPrivacyPolicy } from "../../../../@types/interfaces/cms.interface";
import { POLICY_TYPE, STATUS } from "../../../../constants/status/status";

const PrivacyPolicySchema = new Schema<IPrivacyPolicy>(
  {
    title: {
      ...SCHEMA_DEFINITION_PROPERTY.requiredString,
    },
    type: {
      ...SCHEMA_DEFINITION_PROPERTY.requiredString,
      enum: [POLICY_TYPE.privacy_policy, POLICY_TYPE.terms_and_conditions, POLICY_TYPE.support],
    },
    content: {
      ...SCHEMA_DEFINITION_PROPERTY.requiredString,
    },
    role:{
      ...SCHEMA_DEFINITION_PROPERTY.requiredString,
    },
    status: {
      ...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
      enum: [STATUS.active, STATUS.inactive, STATUS.pending, STATUS.cancelled],
      default: STATUS.active,
    },
    last_edited_by: {
      ...SCHEMA_DEFINITION_PROPERTY.optionalNullObjectId,
      ref: "group_owners",
    },
    publishedAt: {
      ...SCHEMA_DEFINITION_PROPERTY.optionalNullDate,
      default: Date.now,
    },
  }
);

export default PrivacyPolicySchema;