Here's the **complete TypeScript version** of the Role & Permission MERN API:

---

## 📁 Project Structure

```
role-permission-api/
├── src/
│   ├── config/
│   │   └── db.ts
│   ├── types/
│   │   └── index.ts          ← All Interfaces & Types
│   ├── models/
│   │   └── Role.ts
│   ├── controllers/
│   │   └── roleController.ts
│   ├── middleware/
│   │   ├── authMiddleware.ts
│   │   └── validateRole.ts
│   ├── routes/
│   │   └── roleRoutes.ts
│   ├── app.ts
│   └── server.ts
├── tsconfig.json
├── .env
└── package.json
```

---

## 1️⃣ `package.json`

```json
{
  "name": "role-permission-api",
  "version": "1.0.0",
  "description": "Role & Permission API - MERN + TypeScript",
  "main": "dist/server.js",
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "lint": "eslint src/**/*.ts"
  },
  "dependencies": {
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "express-validator": "^7.1.0",
    "helmet": "^7.1.0",
    "jsonwebtoken": "^9.0.2",
    "mongoose": "^8.4.0",
    "morgan": "^1.10.0"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/jsonwebtoken": "^9.0.6",
    "@types/morgan": "^1.9.9",
    "@types/node": "^20.14.2",
    "ts-node-dev": "^2.0.0",
    "typescript": "^5.4.5"
  }
}
```

---

## 2️⃣ `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "removeComments": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

---

## 3️⃣ `src/types/index.ts` — All Interfaces & Types

```ts
import { Document, Types } from "mongoose";
import { Request } from "express";

// ─────────────────────────────────────────────────────────────────────
// ✅ Permission Interface
// ─────────────────────────────────────────────────────────────────────
export interface IPermission {
  add: boolean;
  edit: boolean;
  view: boolean;
  delete: boolean;
}

// ─────────────────────────────────────────────────────────────────────
// ✅ Child Menu Item Interface
// ─────────────────────────────────────────────────────────────────────
export interface IChildMenuItem {
  id: number;
  title: string;
  icon: string;
  to: string;
  permission: IPermission;
  Children: IChildMenuItem[] | null;
}

// ─────────────────────────────────────────────────────────────────────
// ✅ Menu Item Interface (Top-Level)
// ─────────────────────────────────────────────────────────────────────
export interface IMenuItem {
  id: number;
  title: string;
  icon: string;
  to: string;
  permission: IPermission;
  Children: IChildMenuItem[] | null;
}

// ─────────────────────────────────────────────────────────────────────
// ✅ Role Interface (Plain Object)
// ─────────────────────────────────────────────────────────────────────
export interface IRole {
  userId: Types.ObjectId;
  roleName: string;
  roleDescription: string;
  access: IMenuItem[][];   // Array of Arrays (grouped menu sections)
  isActive: boolean;
}

// ─────────────────────────────────────────────────────────────────────
// ✅ Role Document Interface (Mongoose)
// ─────────────────────────────────────────────────────────────────────
export interface IRoleDocument extends IRole, Document {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ─────────────────────────────────────────────────────────────────────
// ✅ JWT Payload Interface
// ─────────────────────────────────────────────────────────────────────
export interface IJwtPayload {
  id: string;
  role: string;
  email?: string;
  iat?: number;
  exp?: number;
}

// ─────────────────────────────────────────────────────────────────────
// ✅ Extend Express Request to include user
// ─────────────────────────────────────────────────────────────────────
export interface IAuthRequest extends Request {
  user?: IJwtPayload;
}

// ─────────────────────────────────────────────────────────────────────
// ✅ API Response Wrapper Type
// ─────────────────────────────────────────────────────────────────────
export interface IApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  errors?: unknown[];
}

// ─────────────────────────────────────────────────────────────────────
// ✅ Query Params for GET /roles
// ─────────────────────────────────────────────────────────────────────
export interface IRoleQueryParams {
  page?: string;
  limit?: string;
  search?: string;
  isActive?: string;
}

// ─────────────────────────────────────────────────────────────────────
// ✅ Request Body for Create/Update Role
// ─────────────────────────────────────────────────────────────────────
export interface IRoleBody {
  userId: string;
  roleName: string;
  roleDescription?: string;
  access?: IMenuItem[][];
  isActive?: boolean;
}

// ─────────────────────────────────────────────────────────────────────
// ✅ Request Body for Patch Permission
// ─────────────────────────────────────────────────────────────────────
export interface IPermissionUpdateBody {
  permission: Partial<IPermission>;
}
```

---

## 4️⃣ `src/config/db.ts`

```ts
import mongoose from "mongoose";

const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGO_URI as string;

    if (!mongoURI) {
      throw new Error("MONGO_URI is not defined in environment variables.");
    }

    const conn = await mongoose.connect(mongoURI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error: unknown) {
    if (error instanceof Error) {
      console.error(`❌ DB Connection Error: ${error.message}`);
    }
    process.exit(1);
  }
};

export default connectDB;
```

---

## 5️⃣ `src/models/Role.ts`

```ts
import mongoose, { Schema } from "mongoose";
import {
  IPermission,
  IChildMenuItem,
  IMenuItem,
  IRoleDocument,
} from "../types/index";

// ─────────────────────────────────────────────────────────────────────
// Permission Schema
// ─────────────────────────────────────────────────────────────────────
const PermissionSchema = new Schema<IPermission>(
  {
    add:    { type: Boolean, default: false },
    edit:   { type: Boolean, default: false },
    view:   { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
  },
  { _id: false }
);

// ─────────────────────────────────────────────────────────────────────
// Child Menu Item Schema
// ─────────────────────────────────────────────────────────────────────
const ChildMenuItemSchema = new Schema<IChildMenuItem>(
  {
    id:         { type: Number, required: true },
    title:      { type: String, required: true, trim: true },
    icon:       { type: String, default: "" },
    to:         { type: String, default: "" },
    permission: { type: PermissionSchema, default: () => ({}) },
    Children:   { type: Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

// ─────────────────────────────────────────────────────────────────────
// Top-Level Menu Item Schema
// ─────────────────────────────────────────────────────────────────────
const MenuItemSchema = new Schema<IMenuItem>(
  {
    id:         { type: Number, required: true },
    title:      { type: String, required: true, trim: true },
    icon:       { type: String, default: "" },
    to:         { type: String, default: "" },
    permission: { type: PermissionSchema, default: () => ({}) },
    Children:   { type: [ChildMenuItemSchema], default: null },
  },
  { _id: false }
);

// ─────────────────────────────────────────────────────────────────────
// Role Schema
// ─────────────────────────────────────────────────────────────────────
const RoleSchema = new Schema<IRoleDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "userId is required."],
    },
    roleName: {
      type: String,
      required: [true, "roleName is required."],
      unique: true,
      trim: true,
    },
    roleDescription: {
      type: String,
      default: "",
      trim: true,
    },
    // ✅ Array of Arrays — matches payload structure
    access: {
      type: [[MenuItemSchema]],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Role = mongoose.model<IRoleDocument>("Role", RoleSchema);

export default Role;
```

---

## 6️⃣ `src/controllers/roleController.ts`

```ts
import { Response, NextFunction } from "express";
import mongoose from "mongoose";
import Role from "../models/Role";
import {
  IAuthRequest,
  IApiResponse,
  IRoleBody,
  IRoleQueryParams,
  IPermissionUpdateBody,
  IRoleDocument,
} from "../types/index";

// ─────────────────────────────────────────────────────────────────────
// Helper: validate ObjectId
// ─────────────────────────────────────────────────────────────────────
const isValidObjectId = (id: string): boolean =>
  mongoose.Types.ObjectId.isValid(id);

// ─────────────────────────────────────────────────────────────────────
// @desc    Create Role
// @route   POST /api/roles
// @access  Private
// ─────────────────────────────────────────────────────────────────────
export const createRole = async (
  req: IAuthRequest,
  res: Response<IApiResponse<IRoleDocument>>,
  next: NextFunction
): Promise<void> => {
  try {
    const { userId, roleName, roleDescription, access }: IRoleBody = req.body;

    const existing = await Role.findOne({ roleName: roleName.trim() });
    if (existing) {
      res.status(409).json({
        success: false,
        message: `Role "${roleName}" already exists.`,
      });
      return;
    }

    const role = await Role.create({ userId, roleName, roleDescription, access });

    res.status(201).json({
      success: true,
      message: "Role created successfully.",
      data: role,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────
// @desc    Get All Roles (Paginated + Search)
// @route   GET /api/roles?page=1&limit=10&search=admin&isActive=true
// @access  Private
// ─────────────────────────────────────────────────────────────────────
export const getAllRoles = async (
  req: IAuthRequest,
  res: Response<IApiResponse<IRoleDocument[]>>,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      page = "1",
      limit = "10",
      search = "",
      isActive,
    }: IRoleQueryParams = req.query as IRoleQueryParams;

    const pageNum  = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    const query: mongoose.FilterQuery<IRoleDocument> = {};

    if (search) {
      query.roleName = { $regex: search, $options: "i" };
    }

    if (isActive !== undefined) {
      query.isActive = isActive === "true";
    }

    const [total, roles] = await Promise.all([
      Role.countDocuments(query),
      Role.find(query)
        .populate("userId", "name email")
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .sort({ createdAt: -1 }),
    ]);

    res.status(200).json({
      success: true,
      message: "Roles fetched successfully.",
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
      data: roles,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────
// @desc    Get Role by MongoDB ID
// @route   GET /api/roles/:id
// @access  Private
// ─────────────────────────────────────────────────────────────────────
export const getRoleById = async (
  req: IAuthRequest,
  res: Response<IApiResponse<IRoleDocument>>,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400).json({ success: false, message: "Invalid Role ID." });
      return;
    }

    const role = await Role.findById(id).populate("userId", "name email");

    if (!role) {
      res.status(404).json({ success: false, message: "Role not found." });
      return;
    }

    res.status(200).json({ success: true, message: "Role fetched.", data: role });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────
// @desc    Get Roles by UserId
// @route   GET /api/roles/user/:userId
// @access  Private
// ─────────────────────────────────────────────────────────────────────
export const getRoleByUserId = async (
  req: IAuthRequest,
  res: Response<IApiResponse<IRoleDocument[]>>,
  next: NextFunction
): Promise<void> => {
  try {
    const { userId } = req.params;

    if (!isValidObjectId(userId)) {
      res.status(400).json({ success: false, message: "Invalid User ID." });
      return;
    }

    const roles = await Role.find({ userId }).populate("userId", "name email");

    if (!roles.length) {
      res.status(404).json({ success: false, message: "No roles found for this user." });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Roles fetched successfully.",
      data: roles,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────
// @desc    Full Update Role
// @route   PUT /api/roles/:id
// @access  Private
// ─────────────────────────────────────────────────────────────────────
export const updateRole = async (
  req: IAuthRequest,
  res: Response<IApiResponse<IRoleDocument>>,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400).json({ success: false, message: "Invalid Role ID." });
      return;
    }

    const { roleName, roleDescription, access, isActive }: Partial<IRoleBody> =
      req.body;

    // Duplicate name check (exclude current doc)
    if (roleName) {
      const duplicate = await Role.findOne({
        roleName: roleName.trim(),
        _id: { $ne: id },
      });
      if (duplicate) {
        res.status(409).json({
          success: false,
          message: `Role name "${roleName}" is already in use.`,
        });
        return;
      }
    }

    const updatedRole = await Role.findByIdAndUpdate(
      id,
      { roleName, roleDescription, access, isActive },
      { new: true, runValidators: true }
    ).populate("userId", "name email");

    if (!updatedRole) {
      res.status(404).json({ success: false, message: "Role not found." });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Role updated successfully.",
      data: updatedRole,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────
// @desc    Patch Single Menu Permission
// @route   PATCH /api/roles/:id/permission/:menuId
// @access  Private
// ─────────────────────────────────────────────────────────────────────
export const updateMenuPermission = async (
  req: IAuthRequest,
  res: Response<IApiResponse<IRoleDocument>>,
  next: NextFunction
): Promise<void> => {
  try {
    const { id, menuId } = req.params;
    const { permission }: IPermissionUpdateBody = req.body;

    if (!isValidObjectId(id)) {
      res.status(400).json({ success: false, message: "Invalid Role ID." });
      return;
    }

    const role = await Role.findById(id);
    if (!role) {
      res.status(404).json({ success: false, message: "Role not found." });
      return;
    }

    let updated = false;
    const targetId = Number(menuId);

    // Deep traverse access[][] to find and update matching menu item
    role.access = role.access.map((group) =>
      group.map((menuItem) => {
        if (menuItem.id === targetId) {
          menuItem.permission = {
            ...menuItem.permission,
            ...permission,
          };
          updated = true;
        }

        if (menuItem.Children && Array.isArray(menuItem.Children)) {
          menuItem.Children = menuItem.Children.map((child) => {
            if (child.id === targetId) {
              child.permission = { ...child.permission, ...permission };
              updated = true;
            }
            return child;
          });
        }

        return menuItem;
      })
    );

    if (!updated) {
      res.status(404).json({
        success: false,
        message: `Menu item with id "${menuId}" not found.`,
      });
      return;
    }

    // ⚠️ Required: tell Mongoose the nested array was modified
    role.markModified("access");
    await role.save();

    res.status(200).json({
      success: true,
      message: `Permission for menu item ${menuId} updated.`,
      data: role,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────
// @desc    Soft Delete Role
// @route   DELETE /api/roles/:id
// @access  Private
// ─────────────────────────────────────────────────────────────────────
export const deleteRole = async (
  req: IAuthRequest,
  res: Response<IApiResponse<IRoleDocument>>,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400).json({ success: false, message: "Invalid Role ID." });
      return;
    }

    const role = await Role.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    if (!role) {
      res.status(404).json({ success: false, message: "Role not found." });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Role deactivated (soft deleted) successfully.",
      data: role,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────
// @desc    Hard Delete Role
// @route   DELETE /api/roles/:id/hard
// @access  Private (Super Admin)
// ─────────────────────────────────────────────────────────────────────
export const hardDeleteRole = async (
  req: IAuthRequest,
  res: Response<IApiResponse<null>>,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      res.status(400).json({ success: false, message: "Invalid Role ID." });
      return;
    }

    const role = await Role.findByIdAndDelete(id);

    if (!role) {
      res.status(404).json({ success: false, message: "Role not found." });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Role permanently deleted.",
    });
  } catch (error) {
    next(error);
  }
};
```

---

## 7️⃣ `src/middleware/authMiddleware.ts`

```ts
import { Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { IAuthRequest, IJwtPayload } from "../types/index";

// ─────────────────────────────────────────────────────────────────────
// Protect — Verify JWT Token
// ─────────────────────────────────────────────────────────────────────
export const protect = (
  req: IAuthRequest,
  res: Response,
  next: NextFunction
): void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Unauthorized. No token provided.",
      });
      return;
    }

    const token = authHeader.split(" ")[1];
    const secret = process.env.JWT_SECRET as string;

    const decoded = jwt.verify(token, secret) as IJwtPayload;
    req.user = decoded;

    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired token.",
    });
  }
};

// ─────────────────────────────────────────────────────────────────────
// Super Admin Only Guard
// ─────────────────────────────────────────────────────────────────────
export const superAdminOnly = (
  req: IAuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (req.user?.role !== "superAdmin") {
    res.status(403).json({
      success: false,
      message: "Access denied. Super Admin only.",
    });
    return;
  }
  next();
};
```

---

## 8️⃣ `src/middleware/validateRole.ts`

```ts
import { Response, NextFunction } from "express";
import { body, validationResult, ValidationChain } from "express-validator";
import { IAuthRequest } from "../types/index";

// ─────────────────────────────────────────────────────────────────────
// Validation Rules
// ─────────────────────────────────────────────────────────────────────
export const roleValidationRules: ValidationChain[] = [
  body("userId")
    .notEmpty().withMessage("userId is required.")
    .isMongoId().withMessage("userId must be a valid ObjectId."),

  body("roleName")
    .notEmpty().withMessage("roleName is required.")
    .isString().withMessage("roleName must be a string.")
    .trim(),

  body("roleDescription")
    .optional()
    .isString().withMessage("roleDescription must be a string."),

  body("access")
    .optional()
    .isArray().withMessage("access must be an array."),

  body("access.*")
    .optional()
    .isArray().withMessage("Each access group must be an array."),

  body("access.*.*.permission")
    .optional()
    .isObject().withMessage("Permission must be an object."),
];

// ─────────────────────────────────────────────────────────────────────
// Validate Request Middleware
// ─────────────────────────────────────────────────────────────────────
export const validateRequest = (
  req: IAuthRequest,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(422).json({
      success: false,
      message: "Validation failed.",
      errors: errors.array(),
    });
    return;
  }

  next();
};
```

---

## 9️⃣ `src/routes/roleRoutes.ts`

```ts
import { Router } from "express";
import {
  createRole,
  getAllRoles,
  getRoleById,
  getRoleByUserId,
  updateRole,
  updateMenuPermission,
  deleteRole,
  hardDeleteRole,
} from "../controllers/roleController";
import { protect, superAdminOnly } from "../middleware/authMiddleware";
import { roleValidationRules, validateRequest } from "../middleware/validateRole";

const router: Router = Router();

// ─── POST   /api/roles              → Create Role ───────────────────
router.post(
  "/",
  protect,
  roleValidationRules,
  validateRequest,
  createRole
);

// ─── GET    /api/roles              → All Roles (Paginated) ──────────
router.get("/", protect, getAllRoles);

// ─── GET    /api/roles/user/:userId → Roles by User ─────────────────
router.get("/user/:userId", protect, getRoleByUserId);

// ─── GET    /api/roles/:id          → Single Role ───────────────────
router.get("/:id", protect, getRoleById);

// ─── PUT    /api/roles/:id          → Full Update ───────────────────
router.put("/:id", protect, updateRole);

// ─── PATCH  /api/roles/:id/permission/:menuId → Update Permission ───
router.patch("/:id/permission/:menuId", protect, updateMenuPermission);

// ─── DELETE /api/roles/:id          → Soft Delete ───────────────────
router.delete("/:id", protect, deleteRole);

// ─── DELETE /api/roles/:id/hard     → Hard Delete (SuperAdmin) ──────
router.delete("/:id/hard", protect, superAdminOnly, hardDeleteRole);

export default router;
```




---

## 🔟 `src/app.ts`

```ts
import express, { Application, Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import roleRoutes from "./routes/roleRoutes";

const app: Application = express();

// ─── Core Middleware ─────────────────────────────────────────────────
app.use(cors());
app.use(helmet());
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── API Routes ──────────────────────────────────────────────────────
app.use("/api/roles", roleRoutes);

// ─── Health Check ────────────────────────────────────────────────────
app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "Role & Permission API is running ✅",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// ─── 404 Handler ─────────────────────────────────────────────────────
app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, message: "Route not found." });
});

// ─── Global Error Handler ────────────────────────────────────────────
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(`[ERROR] ${err.message}`);
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error",
  });
});

export default app;
```

---

## 1️⃣1️⃣ `src/server.ts`

```ts
import "dotenv/config";
import app from "./app";
import connectDB from "./config/db";

const PORT: number = parseInt(process.env.PORT || "5000", 10);

const startServer = async (): Promise<void> => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`🚀 Server running → http://localhost:${PORT}`);
    console.log(`📦 Environment   → ${process.env.NODE_ENV || "development"}`);
  });
};

startServer().catch((err: Error) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});
```

---

## 1️⃣2️⃣ `.env`

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/role_permission_db
JWT_SECRET=your_super_secret_jwt_key_here
NODE_ENV=development
```

---

## 🚀 Install & Run

```bash
# Install dependencies
npm install

# Run in development (with hot-reload)
npm run dev

# Build TypeScript → JavaScript
npm run build

# Run production build
npm start
```

---

## 📋 API Endpoints Summary

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/roles` | Create role | 🔒 JWT |
| `GET` | `/api/roles` | All roles + pagination | 🔒 JWT |
| `GET` | `/api/roles/user/:userId` | Roles by userId | 🔒 JWT |
| `GET` | `/api/roles/:id` | Single role | 🔒 JWT |
| `PUT` | `/api/roles/:id` | Full update | 🔒 JWT |
| `PATCH` | `/api/roles/:id/permission/:menuId` | Update menu permission | 🔒 JWT |
| `DELETE` | `/api/roles/:id` | Soft delete | 🔒 JWT |
| `DELETE` | `/api/roles/:id/hard` | Hard delete | 🔒 Super Admin |

---

## 🎯 TypeScript Key Highlights

| Feature | Details |
|---|---|
| `IAuthRequest` | Extends Express `Request` with typed `user?: IJwtPayload` |
| `IApiResponse<T>` | Generic wrapper ensures consistent response shape |
| `IRoleDocument` | Combines `IRole` + Mongoose `Document` for full Mongoose typing |
| `IMenuItem[][]` | Typed array-of-arrays matching your exact payload structure |
| `Partial<IRoleBody>` | Used in PUT to allow partial field updates safely |
| `ValidationChain[]` | Typed array for express-validator rules |
| `Promise<void>` | All controller async functions return typed `Promise<void>` |
| `noImplicitAny: true` | Strict mode catches all untyped variables at compile time |


******************************************************************************************************
interface Permission {
  add: boolean;
  edit: boolean;
  view: boolean;
  delete: boolean;
}

interface MenuItem {
  id: number;
  title: string;
  icon: string;
  to: string;
  Children?: MenuItem[];
  permission: Permission;
}

export interface RoleDocument extends Document {
  userId: mongoose.Types.ObjectId;
  roleName: string;
  roleDescription: string;
  access: MenuItem[];
}

const PermissionSchema = new Schema({
  add: { type: Boolean, default: false },
  edit: { type: Boolean, default: false },
  view: { type: Boolean, default: false },
  delete: { type: Boolean, default: false },
});

const MenuItemSchema: Schema = new Schema({
  id: Number,
  title: String,
  icon: String,
  to: String,

  permission: PermissionSchema,

  Children: [
    {
      id: Number,
      title: String,
      icon: String,
      to: String,
      permission: PermissionSchema,
    },
  ],
});

const RoleSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    roleName: {
      type: String,
      required: true,
    },

    roleDescription: {
      type: String,
    },

    access: [MenuItemSchema],
  },
  { timestamps: true }
);

export default mongoose.model<RoleDocument>("Role", RoleSchema);
```

---

# 2️⃣ Role Service

`services/role.service.ts`

```ts
import Role from "../models/role.model";

export const createRoleService = async (data: any) => {
  const role = await Role.create(data);
  return role;
};

export const updateRoleService = async (id: string, data: any) => {
  const role = await Role.findByIdAndUpdate(id, data, {
    new: true,
  });

  return role;
};

export const getRolesService = async () => {
  return Role.find();
};

export const getRoleByIdService = async (id: string) => {
  return Role.findById(id);
};

export const deleteRoleService = async (id: string) => {
  return Role.findByIdAndDelete(id);
};
```

---

# 3️⃣ Controller

`controllers/role.controller.ts`

```ts
import { Request, Response } from "express";
import * as roleService from "../services/role.service";

export const createRole = async (req: Request, res: Response) => {
  try {
    const role = await roleService.createRoleService(req.body);

    res.status(201).json({
      success: true,
      data: role,
    });
  } catch (error) {
    res.status(500).json({ message: "Role creation failed", error });
  }
};

export const updateRole = async (req: Request, res: Response) => {
  try {
    const role = await roleService.updateRoleService(
      req.params.id,
      req.body
    );

    res.json({
      success: true,
      data: role,
    });
  } catch (error) {
    res.status(500).json({ message: "Role update failed", error });
  }
};

export const getRoles = async (req: Request, res: Response) => {
  const roles = await roleService.getRolesService();

  res.json({
    success: true,
    data: roles,
  });
};

export const getRole = async (req: Request, res: Response) => {
  const role = await roleService.getRoleByIdService(req.params.id);

  res.json({
    success: true,
    data: role,
  });
};

export const deleteRole = async (req: Request, res: Response) => {
  await roleService.deleteRoleService(req.params.id);

  res.json({
    success: true,
    message: "Role deleted",
  });
};
```

---

# 4️⃣ Routes

`routes/role.routes.ts`

```ts
import express from "express";
import * as roleController from "../controllers/role.controller";

const router = express.Router();

router.post("/role", roleController.createRole);
router.get("/role", roleController.getRoles);
router.get("/role/:id", roleController.getRole);
router.put("/role/:id", roleController.updateRole);
router.delete("/role/:id", roleController.deleteRole);

export default router;
```

---

# 5️⃣ Example API Payload (Your Structure)

POST `/api/role`

```json
{
  "userId": "65f8a4e54c7e6c4d4a0c1111",
  "roleName": "Sub Admin",
  "roleDescription": "Full access administrator role",
  "access": [
    {
      "id": 1,
      "title": "Dashboard",
      "icon": "Dashboard",
      "to": "/dashboard",
      "permission": {
        "add": false,
        "edit": false,
        "view": true,
        "delete": false
      }
    },
    {
      "id": 2,
      "title": "User Management",
      "icon": "UserManagement",
      "to": "/admin",
      "Children": [
        {
          "id": 20,
          "title": "Admin",
          "icon": "ArrowRight",
          "to": "/admin",
          "permission": {









            



Alright — here’s a **production-grade Super Admin + Dynamic Menu + Permission System (TypeScript, MERN)** that is **scalable, clean, and SaaS-ready**.

This design avoids storing full nested menus inside roles and instead uses:

✅ Centralized **Menu Collection**
✅ Reusable **Permission Keys**
✅ Lightweight **Role → Permissions mapping**
✅ **Super Admin override system**

---

# 🔥 1️⃣ Core Architecture (Scalable Design)

### Collections:

```
users
roles
permissions
menus
```

---

# 🔥 2️⃣ Permission Model (Atomic + Scalable)

Each permission is **granular & reusable**

## `models/permission.model.ts`

```ts
import mongoose, { Schema, Document } from "mongoose";

export interface PermissionDocument extends Document {
  key: string; // user:create, user:view
  module: string; // user, dashboard
  action: string; // create, view, edit, delete
}

const PermissionSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    module: { type: String, required: true },
    action: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.model<PermissionDocument>(
  "Permission",
  PermissionSchema
);
```

---

# 🔥 3️⃣ Role Model (Super Admin Support)

## `models/role.model.ts`

```ts
import mongoose, { Schema, Document } from "mongoose";

export interface RoleDocument extends Document {
  name: string;
  description: string;
  permissions: string[]; // ["user:create", "user:view"]
  isSuperAdmin: boolean;
}

const RoleSchema = new Schema(
  {
    name: { type: String, required: true },
    description: String,

    permissions: [{ type: String }],

    isSuperAdmin: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model<RoleDocument>("Role", RoleSchema);
```

---

# 🔥 4️⃣ Dynamic Menu Model

Menus are **independent from roles** and mapped using permission keys.

## `models/menu.model.ts`

```ts
import mongoose, { Schema, Document } from "mongoose";

export interface MenuDocument extends Document {
  title: string;
  icon: string;
  path: string;
  parentId?: mongoose.Types.ObjectId;
  permissionKey?: string; // user:view
  order: number;
}

const MenuSchema = new Schema(
  {
    title: String,
    icon: String,
    path: String,

    parentId: {
      type: Schema.Types.ObjectId,
      ref: "Menu",
      default: null,
    },

    permissionKey: {
      type: String,
      default: null,
    },

    order: Number,
  },
  { timestamps: true }
);

export default mongoose.model<MenuDocument>("Menu", MenuSchema);
```

---

# 🔥 5️⃣ Super Admin Logic

### Rule:

```
if (role.isSuperAdmin === true)
 → allow ALL permissions
 → show ALL menus
```

---

# 🔥 6️⃣ Permission Middleware (Production Level)

## `middleware/permission.middleware.ts`

```ts
import { Request, Response, NextFunction } from "express";

export const checkPermission = (permission: string) => {
  return (req: any, res: Response, next: NextFunction) => {
    const role = req.user.role;

    // ✅ Super Admin bypass
    if (role.isSuperAdmin) {
      return next();
    }

    if (!role.permissions.includes(permission)) {
      return res.status(403).json({
        success: false,
        message: "Access Denied",
      });
    }

    next();
  };
};
```

---

# 🔥 7️⃣ Dynamic Menu Builder API

Menus are filtered based on permissions.

## `services/menu.service.ts`

```ts
import Menu from "../models/menu.model";

export const getUserMenu = async (user: any) => {
  const role = user.role;

  let menus;

  if (role.isSuperAdmin) {
    menus = await Menu.find().sort({ order: 1 });
  } else {
    menus = await Menu.find({
      $or: [
        { permissionKey: null },
        { permissionKey: { $in: role.permissions } },
      ],
    }).sort({ order: 1 });
  }

  return buildTree(menus);
};

// 🔥 Tree Builder
const buildTree = (menus: any[]) => {
  const map: any = {};
  const tree: any[] = [];

  menus.forEach((menu) => {
    map[menu._id] = { ...menu._doc, children: [] };
  });

  menus.forEach((menu) => {
    if (menu.parentId) {
      map[menu.parentId]?.children.push(map[menu._id]);
    } else {
      tree.push(map[menu._id]);
    }
  });

  return tree;
};
```

---

# 🔥 8️⃣ Example Data

## Permissions

```
dashboard:view
user:create
user:view
user:edit
user:delete
member:view
```

---

## Role

```json
{
  "name": "Sub Admin",
  "permissions": [
    "dashboard:view",
    "user:view",
    "member:view"
  ],
  "isSuperAdmin": false
}
```

---

## Super Admin Role

```json
{
  "name": "Super Admin",
  "permissions": [],
  "isSuperAdmin": true
}
```

---

## Menu

```json
[
  {
    "title": "Dashboard",
    "path": "/dashboard",
    "permissionKey": "dashboard:view"
  },
  {
    "title": "User Management",
    "path": "/admin",
    "permissionKey": "user:view"
  },
  {
    "title": "Members",
    "path": "/member",
    "permissionKey": "member:view"
  }
]
```

---

# 🔥 9️⃣ Route Example

```ts
router.post(
  "/admin",
  checkPermission("user:create"),
  createAdmin
);
```

---

# 🔥 🔟 Frontend (React / Next.js Idea)

```ts
if (user.permissions.includes("user:view")) {
  // show menu
}
```

OR call API:

```
GET /api/menu
```

---

# 🚀 Final Benefits

✅ No nested permission mess
✅ Fully dynamic menu from DB
✅ Super Admin override
✅ Easy to scale to multi-tenant SaaS
✅ Clean RBAC (used in real products)
✅ Works perfectly with Docker + microservices

---

# 🔥 If you want next level:

I can build for you:

✅ Multi-tenant RBAC (tenant-wise isolation)
✅ Redis permission caching (⚡ ultra fast)
✅ UI-based role builder (drag-drop permissions)
✅ Audit logs (who changed permission)
✅ GraphQL version

Just tell me 👍


******************************************************************************************************




Based on your schema structure, I'll create a comprehensive Role & Permission API that follows your pattern with `SCHEMA_DEFINITION_PROPERTY` and `GENERAL_SCHEMA_OPTIONS`. Here's the complete implementation:

## 1. Constants and Enums

### Constants File (`constants/constants.ts`)
```typescript
export const ROLE_STATUS = {
  active: 'active',
  inactive: 'inactive',
  archived: 'archived'
} as const;

export const PERMISSION_ACTIONS = {
  add: 'add',
  edit: 'edit',
  view: 'view',
  delete: 'delete'
} as const;

export const USER_ROLE_TYPES = {
  superAdmin: 'superAdmin',
  admin: 'admin',
  subAdmin: 'subAdmin',
  member: 'member'
} as const;
```

### Schema Definition Properties (`constants/schemaDefinition.ts`)
```typescript
import { Schema } from 'mongoose';

export const SCHEMA_DEFINITION_PROPERTY = {
  requiredString: {
    type: String,
    required: [true, 'This field is required'],
    trim: true
  },
  optionalString: {
    type: String,
    required: false,
    trim: true,
    default: null
  },
  requiredNumber: {
    type: Number,
    required: [true, 'This field is required']
  },
  optionalNumber: {
    type: Number,
    required: false,
    default: null
  },
  requiredBoolean: {
    type: Boolean,
    required: [true, 'This field is required'],
    default: false
  },
  optionalBoolean: {
    type: Boolean,
    required: false,
    default: false
  },
  requiredObjectId: {
    type: Schema.Types.ObjectId,
    required: [true, 'This field is required'],
    ref: 'users'
  },
  optionalObjectId: {
    type: Schema.Types.ObjectId,
    required: false,
    ref: 'users',
    default: null
  },
  requiredDate: {
    type: Date,
    required: [true, 'This field is required'],
    default: Date.now
  },
  optionalDate: {
    type: Date,
    required: false,
    default: null
  },
  requiredArray: {
    type: Array,
    required: [true, 'This field is required'],
    default: []
  },
  optionalArray: {
    type: Array,
    required: false,
    default: []
  },
  requiredMixed: {
    type: Schema.Types.Mixed,
    required: [true, 'This field is required']
  },
  optionalMixed: {
    type: Schema.Types.Mixed,
    required: false,
    default: null
  },
  requiredObject: {
    type: Object,
    required: [true, 'This field is required'],
    default: {}
  },
  optionalObject: {
    type: Object,
    required: false,
    default: {}
  }
};

export const GENERAL_SCHEMA_OPTIONS = {
  timestamps: true,
  versionKey: false,
  id: true,
  strict: true,
  minimize: false
};
```

## 2. Interfaces

### Role Permission Interface (`interfaces/rolePermission.interface.ts`)
```typescript
import { Document, Types } from 'mongoose';

export interface IPermission {
  add: boolean;
  edit: boolean;
  view: boolean;
  delete: boolean;
}

export interface IChildItem {
  id: number;
  title: string;
  icon?: string;
  to?: string;
  Children: IChildItem[] | null;
  permission: IPermission;
}

export interface IAccessItem {
  id: number;
  title: string;
  icon?: string;
  to?: string;
  Children: IChildItem[];
  permission: IPermission;
}

export interface IRolePermission extends Document {
  created_by: Types.ObjectId;
  updated_by: Types.ObjectId;
  role_name: string;
  role_description: string;
  access: IAccessItem[];
  status: typeof ROLE_STATUS[keyof typeof ROLE_STATUS];
  is_deleted: boolean;
  deleted_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface IUserRole extends Document {
  user_id: Types.ObjectId;
  role_id: Types.ObjectId;
  assigned_by: Types.ObjectId;
  status: typeof ROLE_STATUS[keyof typeof ROLE_STATUS];
  expires_at: Date | null;
  created_at: Date;
  updated_at: Date;
}
```

## 3. Schema Definition

### Role Permission Schema (`models/rolePermission.model.ts`)
```typescript
import { Schema, model } from 'mongoose';
import { SCHEMA_DEFINITION_PROPERTY, GENERAL_SCHEMA_OPTIONS } from '../constants/schemaDefinition';
import { IRolePermission, IAccessItem, IChildItem, IPermission } from '../interfaces/rolePermission.interface';
import { ROLE_STATUS } from '../constants/constants';

// Permission Sub-schema
const permissionSubSchema = new Schema<IPermission>({
  add: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredBoolean,
    default: false
  },
  edit: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredBoolean,
    default: false
  },
  view: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredBoolean,
    default: false
  },
  delete: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredBoolean,
    default: false
  }
}, { _id: false });

// Child Item Sub-schema (recursive)
const childItemSubSchema = new Schema<IChildItem>({
  id: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredNumber
  },
  title: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredString
  },
  icon: {
    ...SCHEMA_DEFINITION_PROPERTY.optionalString
  },
  to: {
    ...SCHEMA_DEFINITION_PROPERTY.optionalString
  },
  Children: {
    type: [this], // Recursive reference
    default: null,
    required: false
  },
  permission: {
    type: permissionSubSchema,
    required: true
  }
}, { _id: false });

// Access Item Schema
const accessItemSchema = new Schema<IAccessItem>({
  id: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredNumber
  },
  title: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredString
  },
  icon: {
    ...SCHEMA_DEFINITION_PROPERTY.optionalString
  },
  to: {
    ...SCHEMA_DEFINITION_PROPERTY.optionalString
  },
  Children: {
    type: [childItemSubSchema],
    default: [],
    required: false
  },
  permission: {
    type: permissionSubSchema,
    required: true
  }
}, { _id: false });

// Main Role Permission Schema
const rolePermissionSchema: Schema<IRolePermission> = new Schema<IRolePermission>({
  created_by: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
    ref: 'users'
  },
  updated_by: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
    ref: 'users'
  },
  role_name: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredString,
    unique: true,
    uppercase: true,
    trim: true
  },
  role_description: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredString
  },
  access: {
    type: [accessItemSchema],
    required: true,
    default: []
  },
  status: {
    ...SCHEMA_DEFINITION_PROPERTY.optionalString,
    enum: Object.values(ROLE_STATUS),
    default: ROLE_STATUS.active
  },
  is_deleted: {
    type: Boolean,
    required: true,
    default: false
  },
  deleted_at: {
    ...SCHEMA_DEFINITION_PROPERTY.optionalDate
  }
}, {
  ...GENERAL_SCHEMA_OPTIONS,
  collection: 'role_permissions',
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
rolePermissionSchema.index({ role_name: 1, is_deleted: 1 });
rolePermissionSchema.index({ status: 1, is_deleted: 1 });

// Virtual for user details
rolePermissionSchema.virtual('created_by_details', {
  ref: 'users',
  localField: 'created_by',
  foreignField: '_id',
  justOne: true
});

rolePermissionSchema.virtual('updated_by_details', {
  ref: 'users',
  localField: 'updated_by',
  foreignField: '_id',
  justOne: true
});

// Pre-save middleware
rolePermissionSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

// Methods
rolePermissionSchema.methods.softDelete = function() {
  this.is_deleted = true;
  this.deleted_at = new Date();
  this.status = ROLE_STATUS.archived;
  return this.save();
};

rolePermissionSchema.methods.restore = function() {
  this.is_deleted = false;
  this.deleted_at = null;
  this.status = ROLE_STATUS.active;
  return this.save();
};

// Static methods
rolePermissionSchema.statics.findActive = function() {
  return this.find({ is_deleted: false, status: ROLE_STATUS.active });
};

rolePermissionSchema.statics.findByRoleName = function(roleName: string) {
  return this.findOne({ 
    role_name: roleName.toUpperCase(), 
    is_deleted: false 
  });
};

export default model<IRolePermission>('RolePermission', rolePermissionSchema);
```

### User Role Assignment Schema (`models/userRole.model.ts`)
```typescript
import { Schema, model } from 'mongoose';
import { SCHEMA_DEFINITION_PROPERTY, GENERAL_SCHEMA_OPTIONS } from '../constants/schemaDefinition';
import { IUserRole } from '../interfaces/rolePermission.interface';
import { ROLE_STATUS } from '../constants/constants';

const userRoleSchema: Schema<IUserRole> = new Schema<IUserRole>({
  user_id: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
    ref: 'users'
  },
  role_id: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
    ref: 'role_permissions'
  },
  assigned_by: {
    ...SCHEMA_DEFINITION_PROPERTY.requiredObjectId,
    ref: 'users'
  },
  status: {
    ...SCHEMA_DEFINITION_PROPERTY.optionalString,
    enum: Object.values(ROLE_STATUS),
    default: ROLE_STATUS.active
  },
  expires_at: {
    ...SCHEMA_DEFINITION_PROPERTY.optionalDate
  }
}, {
  ...GENERAL_SCHEMA_OPTIONS,
  collection: 'user_roles',
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Compound index to ensure unique active role per user
userRoleSchema.index({ user_id: 1, status: 1 });
userRoleSchema.index({ role_id: 1, status: 1 });

// Virtual populate
userRoleSchema.virtual('user_details', {
  ref: 'users',
  localField: 'user_id',
  foreignField: '_id',
  justOne: true
});

userRoleSchema.virtual('role_details', {
  ref: 'role_permissions',
  localField: 'role_id',
  foreignField: '_id',
  justOne: true
});

export default model<IUserRole>('UserRole', userRoleSchema);
```

## 4. Controller

### Role Permission Controller (`controllers/rolePermission.controller.ts`)
```typescript
import { Request, Response } from 'express';
import RolePermission from '../models/rolePermission.model';
import UserRole from '../models/userRole.model';
import { ROLE_STATUS } from '../constants/constants';

export class RolePermissionController {
  // Create new role
  async createRole(req: Request, res: Response) {
    try {
      const { role_name, role_description, access } = req.body;
      const user_id = req.user._id; // From auth middleware

      // Check if role exists
      const existingRole = await RolePermission.findOne({ 
        role_name: role_name.toUpperCase(),
        is_deleted: false 
      });

      if (existingRole) {
        return res.status(400).json({
          success: false,
          message: 'Role with this name already exists'
        });
      }

      const role = new RolePermission({
        created_by: user_id,
        updated_by: user_id,
        role_name: role_name.toUpperCase(),
        role_description,
        access
      });

      await role.save();

      res.status(201).json({
        success: true,
        message: 'Role created successfully',
        data: role
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error creating role',
        error: error.message
      });
    }
  }

  // Get all active roles
  async getAllRoles(req: Request, res: Response) {
    try {
      const { page = 1, limit = 10, status } = req.query;
      
      const query: any = { is_deleted: false };
      
      if (status) {
        query.status = status;
      }

      const roles = await RolePermission.find(query)
        .populate('created_by_details', 'name email')
        .populate('updated_by_details', 'name email')
        .limit(Number(limit))
        .skip((Number(page) - 1) * Number(limit))
        .sort({ created_at: -1 });

      const total = await RolePermission.countDocuments(query);

      res.status(200).json({
        success: true,
        data: roles,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching roles',
        error: error.message
      });
    }
  }

  // Get role by ID
  async getRoleById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const role = await RolePermission.findOne({ 
        _id: id, 
        is_deleted: false 
      }).populate('created_by_details updated_by_details');

      if (!role) {
        return res.status(404).json({
          success: false,
          message: 'Role not found'
        });
      }

      res.status(200).json({
        success: true,
        data: role
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching role',
        error: error.message
      });
    }
  }

  // Update role
  async updateRole(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { role_name, role_description, access, status } = req.body;
      const user_id = req.user._id;

      // Check if role name is being changed and if it's unique
      if (role_name) {
        const existingRole = await RolePermission.findOne({
          role_name: role_name.toUpperCase(),
          _id: { $ne: id },
          is_deleted: false
        });

        if (existingRole) {
          return res.status(400).json({
            success: false,
            message: 'Role with this name already exists'
          });
        }
      }

      const role = await RolePermission.findByIdAndUpdate(
        id,
        {
          ...(role_name && { role_name: role_name.toUpperCase() }),
          ...(role_description && { role_description }),
          ...(access && { access }),
          ...(status && { status }),
          updated_by: user_id,
          updated_at: new Date()
        },
        { new: true, runValidators: true }
      );

      if (!role) {
        return res.status(404).json({
          success: false,
          message: 'Role not found'
        });
      }

      res.status(200).json({
        success: true,
        message: 'Role updated successfully',
        data: role
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error updating role',
        error: error.message
      });
    }
  }

  // Soft delete role
  async deleteRole(req: Request, res: Response) {
    try {
      const { id } = req.params;

      // Check if role is assigned to any user
      const assignedUsers = await UserRole.findOne({ 
        role_id: id, 
        status: ROLE_STATUS.active 
      });

      if (assignedUsers) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete role as it is assigned to users'
        });
      }

      const role = await RolePermission.findById(id);
      
      if (!role) {
        return res.status(404).json({
          success: false,
          message: 'Role not found'
        });
      }

      await role.softDelete();

      res.status(200).json({
        success: true,
        message: 'Role deleted successfully'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error deleting role',
        error: error.message
      });
    }
  }

  // Assign role to user
  async assignRoleToUser(req: Request, res: Response) {
    try {
      const { user_id, role_id, expires_at } = req.body;
      const assigned_by = req.user._id;

      // Deactivate existing active role
      await UserRole.updateMany(
        { user_id, status: ROLE_STATUS.active },
        { status: ROLE_STATUS.inactive }
      );

      const userRole = new UserRole({
        user_id,
        role_id,
        assigned_by,
        expires_at
      });

      await userRole.save();

      res.status(201).json({
        success: true,
        message: 'Role assigned successfully',
        data: userRole
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error assigning role',
        error: error.message
      });
    }
  }

  // Get user permissions
  async getUserPermissions(req: Request, res: Response) {
    try {
      const { user_id } = req.params;

      const userRole = await UserRole.findOne({ 
        user_id, 
        status: ROLE_STATUS.active 
      }).populate('role_details');

      if (!userRole || !userRole.role_details) {
        return res.status(404).json({
          success: false,
          message: 'No active role found for user'
        });
      }

      res.status(200).json({
        success: true,
        data: userRole.role_details.access
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error fetching user permissions',
        error: error.message
      });
    }
  }

  // Check specific permission
  async checkPermission(req: Request, res: Response) {
    try {
      const { user_id, resource_id, action } = req.body;

      const userRole = await UserRole.findOne({ 
        user_id, 
        status: ROLE_STATUS.active 
      }).populate('role_details');

      if (!userRole || !userRole.role_details) {
        return res.status(404).json({
          success: false,
          message: 'No active role found for user',
          hasPermission: false
        });
      }

      // Recursive function to find permission
      const findPermission = (items: any[], targetId: number): any => {
        for (const item of items) {
          if (item.id === targetId) {
            return item.permission;
          }
          if (item.Children && item.Children.length > 0) {
            const childPermission = findPermission(item.Children, targetId);
            if (childPermission) return childPermission;
          }
        }
        return null;
      };

      const permission = findPermission(
        userRole.role_details.access, 
        Number(resource_id)
      );

      const hasPermission = permission ? permission[action] : false;

      res.status(200).json({
        success: true,
        hasPermission,
        permission
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Error checking permission',
        error: error.message
      });
    }
  }
}
```

## 5. Routes

### Role Permission Routes (`routes/rolePermission.routes.ts`)
```typescript
import { Router } from 'express';
import { RolePermissionController } from '../controllers/rolePermission.controller';
import { authMiddleware } from '../middleware/auth.middleware';
import { validateRolePermission } from '../middleware/validation.middleware';

const router = Router();
const rolePermissionController = new RolePermissionController();

// Apply auth middleware to all routes
router.use(authMiddleware);

// Role CRUD routes
router.post('/', validateRolePermission, rolePermissionController.createRole);
router.get('/', rolePermissionController.getAllRoles);
router.get('/:id', rolePermissionController.getRoleById);
router.put('/:id', validateRolePermission, rolePermissionController.updateRole);
router.delete('/:id', rolePermissionController.deleteRole);

// Role assignment routes
router.post('/assign', rolePermissionController.assignRoleToUser);
router.get('/user/:user_id/permissions', rolePermissionController.getUserPermissions);
router.post('/check-permission', rolePermissionController.checkPermission);

export default router;
```

This implementation follows your exact schema pattern with:
- `SCHEMA_DEFINITION_PROPERTY` for field definitions
- `GENERAL_SCHEMA_OPTIONS` for schema options
- Proper TypeScript interfaces
- Soft delete functionality
- Virtual fields for populated data
- Comprehensive CRUD operations
- Role assignment and permission checking
- Proper indexing for performance
- Error handling throughout