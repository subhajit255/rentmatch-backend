import { model } from "mongoose";
import { ISaveProperty } from "../../../@types/interfaces/saveProperty.interface";
import savePropertySchema from "../../schemaDefiniton/propertySchema/saveProperty.schema";
import { ISavePost } from "../../../@types/interfaces/savePost.interface";
import savePostSchema from "../../schemaDefiniton/propertySchema/savePost.schema";

const WishlistPostModel = model<ISavePost>("wishlist_post", savePostSchema);

export default WishlistPostModel;