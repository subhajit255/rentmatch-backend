import { model } from "mongoose";
import { IProperty } from "../../../@types/interfaces/propertySchema.interface";
import propertySchema from "../../schemaDefiniton/propertySchema/property.schema";
import propertyLogSchema from "../../schemaDefiniton/propertySchema/propertyLogs.schema";

const PropertyLog = model<IProperty>("properties_log", propertyLogSchema);

export default PropertyLog;