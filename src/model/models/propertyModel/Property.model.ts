import { model } from "mongoose";
import { IProperty } from "../../../@types/interfaces/propertySchema.interface";
import propertySchema from "../../schemaDefiniton/propertySchema/property.schema";

const PropertyModel = model<IProperty>("properties", propertySchema);

export default PropertyModel;