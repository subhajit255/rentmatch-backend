import { model } from "mongoose";
import { IRequestProperty } from "../../../@types/interfaces/requestProperty.interface";
import requestPropertySchema from "../../schemaDefiniton/propertySchema/requestProperty.schema";

const RequestPropertyModel = model<IRequestProperty>("requested_properties", requestPropertySchema);

export default RequestPropertyModel;