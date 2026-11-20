import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import slugify from "slugify";
import { MESSAGE } from "../../../../../constants/message";
import PropertyTypeModel from "../../../../../model/models/propertyModel/propertyTypeModel/PropertyType.model";

export const createPropertyType = async (req: Request, res: Response): Promise<any> => {
	try {
		const { name, description, img } = req.body;
		const slug = slugify(name);
		const propertyTypeIcons = img ?? "";
		const propertyType = await PropertyTypeModel.create({
			name,
			slug: slug,
			description,
			img: propertyTypeIcons
		});
		return res.status(StatusCodes.CREATED).json({
			message: MESSAGE.post.succ,
			result: propertyType
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Property type creation unsuccessful!"),
			error
		});
	}
};

export const listPropertyType = async (req: Request, res: Response): Promise<any> => {
	try {
		const propertyTypeList = await PropertyTypeModel.find({
			$or: [{ is_deleted: false }, { is_deleted: { $exists: false } }]
		}).lean();

		// const propertyTypeList = await PropertyTypeModel.find({ is_deleted: false  });
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: propertyTypeList
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Property type fetch unsuccessful!"),
			error
		});
	}
};

export const editPropertyType = async (req: Request, res: Response): Promise<any> => {
	const updatedPropertyType = await PropertyTypeModel.findById(req.params.id, req.body, { new: true });
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: updatedPropertyType
	});
};

export const updatePropertyType = async (req: Request, res: Response): Promise<any> => {
	// Logic for updating a Property Type
	const updatedPropertyType = await PropertyTypeModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.put.succ,
		result: updatedPropertyType
	});
};

export const deletePropertyType = async (req: Request, res: Response): Promise<any> => {
	const id = req.params.id;
	const DeletedData = await PropertyTypeModel.findByIdAndUpdate(id, { is_deleted: true }, { new: true }).lean();
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.delete.succ,
		result: DeletedData
	});
};
