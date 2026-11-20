import { model } from "mongoose";
import { IPropertyType } from "../../../../@types/interfaces/propertyType.interface";
import propertyTypeSchema from "../../../schemaDefiniton/propertySchema/propertyTypeSchema/propertyType.schema";

const PropertyTypeModel = model<IPropertyType>("property_types", propertyTypeSchema);

export default PropertyTypeModel;
