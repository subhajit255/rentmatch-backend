import { model } from "mongoose";
import { IRequestPropertyPost } from "../../../../@types/interfaces/requestPropertyPost.interface";
import requestPropertyPostSchema from "../../../schemaDefiniton/propertySchema/propertyPostSchema/requestPropertyPost.schema";

const RequestPropertyPostModel = model<IRequestPropertyPost>("requested_property_posts", requestPropertyPostSchema);

export default RequestPropertyPostModel;