// models/PrivacyPolicy.js
import { model } from "mongoose";
import PrivacyPolicySchema from "../../../schemaDefiniton/cms/privacyPolicySchema/privacyPolicy.schema";
import { IPrivacyPolicy } from "../../../../@types/interfaces/cms.interface";

const PrivacyPolicyModel = model<IPrivacyPolicy>("privacy_policys", PrivacyPolicySchema);
export default PrivacyPolicyModel;