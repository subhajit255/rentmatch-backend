import { model } from "mongoose";
import { IFAQ, IFB } from "../../../../@types/interfaces/cms.interface";
import faqSchema from "../../../schemaDefiniton/cms/faqSchemas/faq.schema";
import feedBackSchema from "../../../schemaDefiniton/cms/feedBackSchema/feedBack.schema";

const FeedBackModel = model<IFB>("feedBacks", feedBackSchema);
export default FeedBackModel;
