import { model } from "mongoose"
import helpDeskSchema from "../../../schemaDefiniton/cms/helpDesk.schema";
import { IHD } from "../../../../@types/interfaces/cms.interface";

const HelpDeskModel = model<IHD>("helpdesks", helpDeskSchema);
export default HelpDeskModel;