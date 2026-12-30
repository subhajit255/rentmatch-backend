import { model } from "mongoose";
import deviceTokenSchema from "../../schemaDefiniton/userManagmentSchema/deviceToken.schema";
import { IDeviceToken } from "../../../@types/interfaces/deviceToken.interface";

const DeviceTokenModel = model<IDeviceToken>("device_tokens", deviceTokenSchema);

export default DeviceTokenModel;
