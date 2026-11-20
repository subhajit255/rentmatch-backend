
import { model } from "mongoose";
import { IRolePermission } from "../../../../@types/interfaces/rolePermission.interface";
import rolePermissionSchema from "../../../schemaDefiniton/service/rolePermission/rolePermission.schema";

const RolePermissionModel = model<IRolePermission>("role_permissions", rolePermissionSchema);

export default RolePermissionModel;
