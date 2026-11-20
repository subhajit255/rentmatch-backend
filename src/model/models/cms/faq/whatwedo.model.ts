import { model } from "mongoose";
import { IWWD } from "../../../../@types/interfaces/cms.interface";
import whatwedoSchema from "../../../schemaDefiniton/cms/whatwedoSchema/whatwedo.schema";


const WhatwedoModel = model<IWWD>("whatwedos", whatwedoSchema);
export default WhatwedoModel;