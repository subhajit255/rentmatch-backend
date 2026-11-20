import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../../constants/message";
import FaqModel from "../../../../../model/models/cms/faq/faq.model";

export const createFaq = async (req: Request, res: Response): Promise<any> => {
	try {
		const { name, role, description } = req.body;
		const faq = await FaqModel.create({
			name,
			description,
		});
		return res.status(StatusCodes.CREATED).json({
			message: MESSAGE.post.succ,
			result: faq
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Property type creation unsuccessful!"),
			error
		});
	}
};

export const listFaq = async (req: Request, res: Response): Promise<any> => {
	try {
		const faqList = await FaqModel.find();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: faqList
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Property type fetch unsuccessful!"),
			error
		});
	}
};

export const editFaq = async (req: Request, res: Response): Promise<any> => {
	const updatedFaq = await FaqModel.findById(req.params.id, req.body, { new: true });
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: updatedFaq
	});
};

export const updateFaq = async (req: Request, res: Response): Promise<any> => {
	// Logic for updating a Property Type
	const updatedFaq = await FaqModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.put.succ,
		result: updatedFaq
	});
};

export const deleteFaq = async (req: Request, res: Response): Promise<any> => {
	const id = req.params.id;
	const DeletedData = await FaqModel.findByIdAndDelete(id);
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.delete.succ,
		result: DeletedData
	});
};

// *********************************************************************************
