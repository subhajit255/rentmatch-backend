import { model } from "mongoose";
import { IFAQ } from "../../../../@types/interfaces/cms.interface";
import faqSchema from "../../../schemaDefiniton/cms/faqSchemas/faq.schema";

const FaqModel = model<IFAQ>("faqs", faqSchema);
export default FaqModel;
