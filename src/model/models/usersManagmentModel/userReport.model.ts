import { model } from "mongoose";
import userReportSchema from "../../schemaDefiniton/userManagmentSchema/userReport.schema";

const UserReportModel = model("user_reports", userReportSchema);

export default UserReportModel;
