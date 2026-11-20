import { model } from "mongoose";
import { IMemberLog } from "../../../@types/interfaces/memberLog.interface";
import memberLogSchema from "../../schemaDefiniton/userManagmentSchema/memberLog.schema";

const MemberLogModel = model<IMemberLog>("member_logs", memberLogSchema);

export default MemberLogModel;
