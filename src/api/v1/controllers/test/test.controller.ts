import e, { Request, Response } from "express";
import mongoose, { Model } from "mongoose";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../constants/message";
import service from "../../../../services";
import subscriptionModel from "../../../../model/models/subscriptionModel/subscription.model";
import slugify from "slugify";
import { transaction, transactionStatusUpdate } from "../../../../services/transaction/transaction.service";
import { createMessage } from "../../../../services/sms/twilio.services";
import { processPayment } from "../../../../services/payment/stripe.service";
import { uploadImageToS3Service } from "../../../../services/uploadImageS3/UploadImageS3";
import { notification } from "../../../../services/notification/notification/notification.service";
import { sendPushNotification } from "../../../../services/notification/firebase/sendPushNotification.services";
import memberModel from "../../../../model/models/usersManagmentModel/member.model";
import notificationModel from "../../../../model/models/settingModel/notification.model";
import { send } from "node:process";
// import { sendPushNotification } from "../../../../services/notification/firebase/sendPushNotification.services";
import fs from "fs";
import { sendEmail } from "../../../../services/email/email";
import { audioConverter } from "../../../../utils/audioConverter";
// import { generatePresignedUrl } from "../../../../services/uploadImageS3/UploadImageS3"; // Corrected file path
export const testStripePayment = async (req: Request, res: Response): Promise<any> => {
	// let data = await processPayment("67e66eaace75f5b8723f4737", "67e670ca3af375a8be79c798", "subscriptions", 100);
	// let data = await processPayment("67e66eaace75f5b8723f4737", "67e670ca3af375a8be79c798", "orders", 100);
	// console.log("data============================", data);
	//transaction test
	// console.log("transaction test");
	// const transactionPayload = {
	// 	payment_intent_id: "pi_3QurIkBuHqQNZg721HRZi4cf",
	// 	member_id: "67af4847b09273890c854668",
	// 	amount: 100,
	// 	payment_status: "success",
	// 	payment_type: "stripe",   ///stripe, wallet
	// 	status: "success",
	// 	message: "payment success",
	// 	transaction_date: "2023-04-27T06:30:00.000Z",
	// };
	// const transactionPayload = {
	// 	id: "67b888336c21510beb9d3586",
	// 	payment_status: "success",
	// }
	// let data = await transaction(transactionPayload);
	// let data = await transactionStatusUpdate(transactionPayload);
	//wallet test
	// console.log("wallet payment");
	// const $walletPayload = {
	// 	member_id: "67af4847b09273890c854668",
	// 	amount: 100,
	// 	currency: "usd",
	// 	description: "test payment",
	// 	payment_method: "card",
	// 	payment_type: "wallet",
	// 	status: "success"
	// };
	// let data = await wallet($walletPayload);
	//stripe test
	// console.log("stripe payment");
	// let data = await processPayment('1', 100, "usd", "card");
	// return res.status(StatusCodes.OK).json({
	// 	message: MESSAGE.custom("Subscription fetch successfully!"),
	// 	data
	// });
};

export const testSmsSend = async (req: Request, res: Response): Promise<any> => {
	return createMessage("+918972344111", "0987");
};

export const testImageUpload = async (req: Request, res: Response): Promise<any> => {
	console.log("*****************Image upload test successfully");
	console.log(req.body);
	console.log("*****************Image upload test successfully");
	console.log(req.files);
	console.log("*****************Image upload test end");

	if (!req.files || !("dog_photo" in req.files)) {
		return res.status(422).json({
			message: MESSAGE.post.custom("Employee Photo not found")
		});
	}
	const employeePhoto = req.files["dog_photo"][0];
	const employeePhotoBuffer = employeePhoto.buffer;

};

export const sendPushgNotification = async (req: Request, res: Response): Promise<any> => {
	const { deviceToken, message } = req.body;

	const testSendNotification = await sendPushNotification(deviceToken, message);
};
export const sendNotification = async (req: Request, res: Response): Promise<any> => {
	const {
		title,
		message,
		member_id,
		group_owner_id
	} = req.body;

	// console.log("=================================testSendNotification", req.body);

	const data = {
		title,
		message,
		member_id,
		group_owner_id,
	};
	// console.log("=================================testSendNotification_____________________", data);

	const createNotification = await notification(data);
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.post.succ,
		result: createNotification
	});
};
export const notificationList = async (req: Request, res: Response): Promise<any> => {
	const memberId = req.params.id;
	const memberInstances = await notificationModel.find().sort({ _id: -1 }).lean();
	// const memberInstances = await notificationModel.find({ member_id: memberId }).lean();
	// console.log("=================================testSendNotification", memberInstances);
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: memberInstances
	});
};

export const testOtpSendSmtp = async (req: Request, res: Response): Promise<any> => {
	try {
		console.log("============================testOtpSendSmtp", req.body);
		const { email } = req.body;
		const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
		const sendEmailaa = await sendEmail(email, "Your OTP Code", "Your OTP code is: " + generatedOtp);
		console.log("============================testOtpSendSmtp111", sendEmailaa);
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: { generatedOtp, email }
		});

	} catch (error) {
		console.error("Error in testConnection:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			message: MESSAGE.get.fail,
			error
		});
	}
};


export const musicalDocumentUpdate = async (req: Request, res: Response): Promise<any> => {
	const propertyId = req.params.id || req.body.propertyId; // Adjust based on your route params


	const files = req.files as { [fieldname: string]: Express.Multer.File[] };
	const videoFiles = files?.videos || [];

	if (!videoFiles.length) {
		return res.status(400).json({ success: false, message: 'No video files uploaded' });
	}

	// 2. Process Files using the Utility
	// We pass the propertyId so the utility can create a subfolder /uploads/property-audio/{id}/
	const results = await audioConverter.processBatch(videoFiles, {
		propertyId: propertyId,
		quality: 'high',
		deleteInput: true
	});

	console.log("results", results);

	const successfulAudios = results.results.filter(r => r.success)
		.map(r => ({
			original_name: r.originalFilename,
			file_path: r.outputPath, // Relative path for frontend access
			file_name: r.filename,
			size: r.size,
			mime_type: 'audio/mpeg',
			uploaded_at: new Date()
		}));

	console.log("successfulAudios", successfulAudios);

	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: successfulAudios
	});

}