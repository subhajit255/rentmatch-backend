import { model } from "mongoose";
import { INotification } from "../../../../@types/interfaces/notification.interface";
import notificationSchema from "../../../schemaDefiniton/settingSchema/notification.schema";

const NotificationModel = model<INotification>("notifications", notificationSchema);

export default NotificationModel;
