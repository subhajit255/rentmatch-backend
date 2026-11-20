import { model } from "mongoose";
import { IGroupOwner } from "../../../@types/interfaces/groupOwnerSchema.interface";
import groupOwnerSchema from "../../schemaDefiniton/userManagmentSchema/groupOwner.schema";

const GroupOwnerModel = model<IGroupOwner>("group_owners", groupOwnerSchema);

export default GroupOwnerModel;
