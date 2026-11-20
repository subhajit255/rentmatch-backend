import { model } from "mongoose";
import propertyMasterSchema from "../../../schemaDefiniton/propertySchema/propertyMasterSchema/propertyMaster.schema";
import { IPropertyMaster } from "../../../../@types/interfaces/propertyAmenity.interface";


const PropertyMasterModel = model<IPropertyMaster>("property_masters", propertyMasterSchema);

export default PropertyMasterModel;