import { model } from "mongoose";
import { ISaveProperty } from "../../../@types/interfaces/saveProperty.interface";
import savePropertySchema from "../../schemaDefiniton/propertySchema/saveProperty.schema";

const WishlistPropertyModel = model<ISaveProperty>("wishlist_properties", savePropertySchema);

export default WishlistPropertyModel;