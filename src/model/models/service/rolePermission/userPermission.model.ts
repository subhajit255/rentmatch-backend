
import { model } from "mongoose";
import userPermissionSchema from "../../../schemaDefiniton/service/rolePermission/userPermission.schema";
import { IUserPermission } from "../../../../@types/interfaces/userPermission.interface";

const UserPermissionModel = model<IUserPermission>("user_permissions", userPermissionSchema);

export default UserPermissionModel;
