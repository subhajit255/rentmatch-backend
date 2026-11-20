
import { model } from "mongoose";
import messageSchema from "../../../schemaDefiniton/service/chat/message.schema";
import scheduleSchema from "../../../schemaDefiniton/service/schedule/schedule.schema";
import { ISchedule } from "../../../../@types/interfaces/schedule.interface";

const ScheduleModel = model<ISchedule>("schedules", scheduleSchema);

export default ScheduleModel;