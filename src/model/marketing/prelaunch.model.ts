import { model } from "mongoose";
import { IPrelaunchWaitlist } from "../../@types/interfaces/marketing/prelaunch.interface";
import prelaunchWaitlistSchema from "../schemaDefiniton/marketing/prelaunch.schema";

const PrelaunchWaitlistModel = model<IPrelaunchWaitlist>("prelaunch_waitlist", prelaunchWaitlistSchema);

export default PrelaunchWaitlistModel;
