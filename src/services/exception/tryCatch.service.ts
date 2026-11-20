// // utils/asyncHandler.ts
// import { Request, Response, NextFunction } from 'express';
// import { StatusCodes } from 'http-status-codes';
// import { MESSAGE } from '../config/message';

// export const asyncHandler = (fn: Function) => {
//   return async (req: Request, res: Response, next: NextFunction) => {
//     try {
//       await fn(req, res, next);
//     } catch (error) {
//       console.error(`Error in ${req.method} ${req.originalUrl}:`, error);
      
//       return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
//         message: MESSAGE.get.fail,
//         error: error.message || 'Internal server error',
//         stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
//       });
//     }
//   };
// };

// // propertyMasterController.ts
// import { asyncHandler } from '../utils/asyncHandler';

// export const propertyMasterList = asyncHandler(async (req: Request, res: Response): Promise<any> => {
//   const { data } = req.params;
//   console.log("data ::: ", data);
  
//   let result: any = {};
  
//   if (data) {
//     const types = data.split(',');
    
//     for (let type of types) {
//       const trimmedType = type.trim();
//       const propertyList = await PropertMasterModel.find({ type: trimmedType }).lean();
      
//       result[trimmedType] = {
//         _id: propertyList.length > 0 ? propertyList[0]._id : new mongoose.Types.ObjectId(),
//         type: trimmedType,
//         data: propertyList
//       };
//     }
//   } else {
//     const allProperties = await PropertMasterModel.find().lean();
    
//     const groupedByType = allProperties.reduce((acc: any, property) => {
//       const type = property.type;
      
//       if (!acc[type]) {
//         acc[type] = {
//           _id: property._id,
//           type: type,
//           data: []
//         };
//       }
      
//       acc[type].data.push(property);
//       return acc;
//     }, {});
    
//     result = groupedByType;
//   }
  
//   return res.status(StatusCodes.OK).json({
//     message: MESSAGE.get.succ,
//     result: result
//   });
// });

// Option 2: Custom Decorator (TypeScript)
// decorators/tryCatch.decorator.ts

// import { Request, Response } from 'express';
// import { StatusCodes } from 'http-status-codes';
// import { MESSAGE } from '../config/message';

// export function TryCatch() {
//   return function (
//     target: any,
//     propertyKey: string,
//     descriptor: PropertyDescriptor
//   ) {
//     const originalMethod = descriptor.value;
    
//     descriptor.value = async function (...args: any[]) {
//       const req: Request = args[0];
//       const res: Response = args[1];
      
//       try {
//         return await originalMethod.apply(this, args);
//       } catch (error) {
//         console.error(`Error in ${propertyKey}:`, error);
        
//         return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
//           message: MESSAGE.get.fail,
//           error: error.message || 'Internal server error',
//           stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
//         });
//       }
//     };
    
//     return descriptor;
//   };
// }

// // propertyMasterController.ts
// import { TryCatch } from '../decorators/tryCatch.decorator';

// export class PropertyMasterController {
//   @TryCatch()
//   static async propertyMasterList(req: Request, res: Response): Promise<any> {
//     const { data } = req.params;
//     console.log("data ::: ", data);
    
//     let result: any = {};
    
//     if (data) {
//       const types = data.split(',');
      
//       for (let type of types) {
//         const trimmedType = type.trim();
//         const propertyList = await PropertMasterModel.find({ type: trimmedType }).lean();
        
//         result[trimmedType] = {
//           _id: propertyList.length > 0 ? propertyList[0]._id : new mongoose.Types.ObjectId(),
//           type: trimmedType,
//           data: propertyList
//         };
//       }
//     } else {
//       const allProperties = await PropertMasterModel.find().lean();
      
//       const groupedByType = allProperties.reduce((acc: any, property) => {
//         const type = property.type;
        
//         if (!acc[type]) {
//           acc[type] = {
//             _id: property._id,
//             type: type,
//             data: []
//           };
//         }
        
//         acc[type].data.push(property);
//         return acc;
//       }, {});
      
//       result = groupedByType;
//     }
    
//     return res.status(StatusCodes.OK).json({
//       message: MESSAGE.get.succ,
//       result: result
//     });
//   }
// }

//Option 3: Middleware Approach
// middlewares/error.middleware.ts
// import { Request, Response, NextFunction } from 'express';
// import { StatusCodes } from 'http-status-codes';
// import { MESSAGE } from '../config/message';

// export const errorMiddleware = (err: any, req: Request, res: Response, next: NextFunction) => {
//   console.error(`Error in ${req.method} ${req.originalUrl}:`, err);
  
//   return res.status(err.status || StatusCodes.INTERNAL_SERVER_ERROR).json({
//     message: err.message || MESSAGE.get.fail,
//     error: err.error || 'Internal server error',
//     stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
//   });
// };

// // Then in your route handlers, you can throw errors
// export const propertyMasterList = async (req: Request, res: Response, next: NextFunction): Promise<any> => {
//   try {
//     const { data } = req.params;
//     console.log("data ::: ", data);
    
//     let result: any = {};
    
//     if (data) {
//       const types = data.split(',');
      
//       for (let type of types) {
//         const trimmedType = type.trim();
//         const propertyList = await PropertMasterModel.find({ type: trimmedType }).lean();
        
//         result[trimmedType] = {
//           _id: propertyList.length > 0 ? propertyList[0]._id : new mongoose.Types.ObjectId(),
//           type: trimmedType,
//           data: propertyList
//         };
//       }
//     } else {
//       const allProperties = await PropertMasterModel.find().lean();
      
//       const groupedByType = allProperties.reduce((acc: any, property) => {
//         const type = property.type;
        
//         if (!acc[type]) {
//           acc[type] = {
//             _id: property._id,
//             type: type,
//             data: []
//           };
//         }
        
//         acc[type].data.push(property);
//         return acc;
//       }, {});
      
//       result = groupedByType;
//     }
    
//     return res.status(StatusCodes.OK).json({
//       message: MESSAGE.get.succ,
//       result: result
//     });
//   } catch (error) {
//     // Pass error to middleware
//     next(error);
//   }
// };

// // In your app.ts or server.ts
// import { errorMiddleware } from './middlewares/error.middleware';

// app.use(errorMiddleware); // Should be the last middleware


// Option 4: Simple Utility Function
// utils/tryCatch.ts
// export const tryCatch = async <T>(
//   fn: () => Promise<T>,
//   errorHandler?: (error: any) => void
// ): Promise<[T | null, any]> => {
//   try {
//     const result = await fn();
//     return [result, null];
//   } catch (error) {
//     if (errorHandler) {
//       errorHandler(error);
//     }
//     return [null, error];
//   }
// };

// // In your controller
// import { tryCatch } from '../utils/tryCatch';

// export const propertyMasterList = async (req: Request, res: Response): Promise<any> => {
//   const { data } = req.params;
//   console.log("data ::: ", data);
  
//   const [result, error] = await tryCatch(async () => {
//     let result: any = {};
    
//     if (data) {
//       const types = data.split(',');
      
//       for (let type of types) {
//         const trimmedType = type.trim();
//         const propertyList = await PropertMasterModel.find({ type: trimmedType }).lean();
        
//         result[trimmedType] = {
//           _id: propertyList.length > 0 ? propertyList[0]._id : new mongoose.Types.ObjectId(),
//           type: trimmedType,
//           data: propertyList
//         };
//       }
//     } else {
//       const allProperties = await PropertMasterModel.find().lean();
      
//       const groupedByType = allProperties.reduce((acc: any, property) => {
//         const type = property.type;
        
//         if (!acc[type]) {
//           acc[type] = {
//             _id: property._id,
//             type: type,
//             data: []
//           };
//         }
        
//         acc[type].data.push(property);
//         return acc;
//       }, {});
      
//       result = groupedByType;
//     }
    
//     return result;
//   });
  
//   if (error) {
//     console.error("Error in propertyMasterList:", error);
//     return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
//       message: MESSAGE.get.fail,
//       error: error.message
//     });
//   }
  
//   return res.status(StatusCodes.OK).json({
//     message: MESSAGE.get.succ,
//     result: result
//   });
// };

// Option 5: Express 5 Automatic Error Handling

// Express 5 automatically catches async errors
// export const propertyMasterList = async (req: Request, res: Response): Promise<any> => {
//   const { data } = req.params;
//   console.log("data ::: ", data);
  
//   let result: any = {};
  
//   if (data) {
//     const types = data.split(',');
    
//     for (let type of types) {
//       const trimmedType = type.trim();
//       const propertyList = await PropertMasterModel.find({ type: trimmedType }).lean();
      
//       result[trimmedType] = {
//         _id: propertyList.length > 0 ? propertyList[0]._id : new mongoose.Types.ObjectId(),
//         type: trimmedType,
//         data: propertyList
//       };
//     }
//   } else {
//     const allProperties = await PropertMasterModel.find().lean();
    
//     const groupedByType = allProperties.reduce((acc: any, property) => {
//       const type = property.type;
      
//       if (!acc[type]) {
//         acc[type] = {
//           _id: property._id,
//           type: type,
//           data: []
//         };
//       }
      
//       acc[type].data.push(property);
//       return acc;
//     }, {});
    
//     result = groupedByType;
//   }
  
//   return res.status(StatusCodes.OK).json({
//     message: MESSAGE.get.succ,
//     result: result
//   });
//   // No need for try-catch, Express 5 will catch async errors
// };