import { model } from "mongoose";
import userPreferenceSchema from "../../schemaDefiniton/userManagmentSchema/userPreference.schema";
import { IUserPreference } from "../../../@types/interfaces/userPreference.interface";

const UserPreferenceModel = model<IUserPreference>("user_preferences", userPreferenceSchema);

export default UserPreferenceModel;
