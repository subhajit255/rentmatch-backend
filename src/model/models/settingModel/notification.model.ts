import { model } from "mongoose";
import notificationSchema from "../../schemaDefiniton/settingSchema/notification.schema";
import { INotification } from "../../../@types/interfaces/notification.interface";

const NotificationModel = model<INotification>("notifactions", notificationSchema);

export default NotificationModel;
