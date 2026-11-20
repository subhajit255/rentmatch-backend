
import { Request, Response } from "express";
import PrivacyPolicyModel from "../../../../../model/models/cms/faq/privacyPolicy.model";
import { error } from "console";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../../constants/message";
import { getDetailsByEmail } from "../../../../../services/common/commonFunction.service";

// routes/privacyPolicy.js
export const getLegalTerms = async (req: Request, res: Response): Promise<any> => {
	const { type } = req.params;
	let query = type ? { type: type.toUpperCase(), status: "ACTIVE" } : {}
	try {
		const policy = await PrivacyPolicyModel.find(query).lean();

		if (!policy || policy.length === 0) {
			return res.status(StatusCodes.OK).json({
				message: MESSAGE.get.empty,
				result: []
			})
		}

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: policy
		})
	} catch (err) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Property type fetch unsuccessful!"),
			error
		});
	}
};

export const createLegalTerms = async (req: Request, res: Response): Promise<any> => {
	const { title, content, type, role } = req.body;
	const userDetails = await getDetailsByEmail(req.user.email);

	if (!content) {
		throw new Error("Content is required");
	}
	try {
		const isCreate = await PrivacyPolicyModel.findOneAndUpdate(
			{ type,role }, // Query by type, not ID
			{
				$set: {
					title,
					content,
					role,
					type,
					lastEditedBy: userDetails?._id,
				},
			},
			{
				upsert: true,
				new: true,
				setDefaultsOnInsert: true,
			}
		);

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: isCreate
		})

	} catch (err) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Property type fetch unsuccessful!"),
			error
		});
	}
};

export const getLegalTermsDetails = async (req: Request, res: Response): Promise<any> => {
	const { id } = req.params;

	try {
		const policy = await PrivacyPolicyModel.findById(id).lean().exec();

		if (!policy) {
			return res.status(StatusCodes.OK).json({
				message: MESSAGE.get.empty,
				result: []
			})
		}

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: policy
		})
	} catch (err) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Property type fetch unsuccessful!"),
			error
		});
	}
}

