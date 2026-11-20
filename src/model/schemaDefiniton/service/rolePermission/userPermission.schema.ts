import { Schema } from "mongoose";
import SCHEMA_DEFINITION_PROPERTY from "../../../../constants/model/model.constant";
import { GENERAL_SCHEMA_OPTIONS } from "../../../../constants/model/schemaOption";
import { ROLES } from "../../../../constants/roles/roles";
import { IUserPermission } from "../../../../@types/interfaces/userPermission.interface";
const mongoose = require('mongoose');

const permissionSchema = new mongoose.Schema({
  add: { ...SCHEMA_DEFINITION_PROPERTY.optionalBoolean },
  edit: { ...SCHEMA_DEFINITION_PROPERTY.optionalBoolean },
  view: { ...SCHEMA_DEFINITION_PROPERTY.optionalBoolean },
  delete: { ...SCHEMA_DEFINITION_PROPERTY.optionalBoolean },
});

const menuItemSchema = new mongoose.Schema({
  title: { ...SCHEMA_DEFINITION_PROPERTY.requiredString },
  icon: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString },
  to: { ...SCHEMA_DEFINITION_PROPERTY.optionalNullString },
  permission: permissionSchema,
});

menuItemSchema.add({
  children: {
    type: [menuItemSchema],
    default: null
  }
});

const userPermissionSchema: Schema<IUserPermission> = new Schema<IUserPermission>(
  {
    user_id: {
      ...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
      ref: "members",
    },
    role: {
      ...SCHEMA_DEFINITION_PROPERTY.requiredString,
      enum: [ROLES.admin, ROLES.member, ROLES.tenant]
    },
    role_description: {
      ...SCHEMA_DEFINITION_PROPERTY.optionalNullString,
    },
    access: {
      type: [menuItemSchema],
      required: true,
    },
  },
  {
    ...GENERAL_SCHEMA_OPTIONS,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

export default userPermissionSchema;
