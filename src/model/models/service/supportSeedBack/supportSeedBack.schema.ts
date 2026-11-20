import { model } from "mongoose";
import { ISupportSeedBack } from "../../../../@types/interfaces/supportSeedBack.interface";
import supportSeedBackSchema from "../../../schemaDefiniton/service/supportSeedBack/supportSeedBack.schema";

const SupportFeedBackModel = model<ISupportSeedBack>("support_feed_backs", supportSeedBackSchema);

export default SupportFeedBackModel;
