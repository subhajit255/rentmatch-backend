import { model } from "mongoose";
import { Ilandlord } from "../../../@types/interfaces/landlord.interface";
import landlordSchema from "../../schemaDefiniton/userManagmentSchema/landlord.schema";

const landlordModel = model<Ilandlord>("landlords", landlordSchema);

export default landlordModel;
