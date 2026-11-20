import { Express } from "express";
import { model } from "mongoose";
import { IPropertyPost } from "../../../../@types/interfaces/propertyPost.interface";
import propertysPostSchema from "../../../schemaDefiniton/propertySchema/propertyPostSchema/propertysPost.schema";

const PropatyPostModel = model<IPropertyPost>("property_posts", propertysPostSchema)

export default PropatyPostModel;