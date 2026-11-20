import RolePermissionModel from "../../model/models/service/rolePermission/rolePermission.model";

export const createRole = async (data: any) => {
  return await RolePermissionModel.create(data);
};

export const getRoles = async () => {
  return await RolePermissionModel.find();
};

export const getRoleById = async (id: string) => {
  return await RolePermissionModel.findById(id);
};

export const updateRole = async (id: string, data: any) => {
  return await RolePermissionModel.findByIdAndUpdate(id, data, { new: true });
};

export const deleteRole = async (id: string) => {
  return await RolePermissionModel.findByIdAndDelete(id);
};