import { Request, Response } from "express";
import { MESSAGE } from "../../../../constants/message";
import { StatusCodes } from "http-status-codes";
import { processPayment, verifyPaymentViaStripe } from "../../../../services/payment/stripe.service";
import MemberSubscriptionModel from "../../../../model/models/usersManagmentModel/memberSubscription.model";
import SubscriptionModel from "../../../../model/models/subscriptionModel/subscription.model";
import MemberModel from "../../../../model/models/usersManagmentModel/member.model";
import { STRIPE_SECRET_KEY } from "../../../../config/config";
import { transactionStatusUpdate } from "../../../../services/transaction/transaction.service";
import TransactionModel from "../../../../model/models/transactionModel/transaction.model";
import { PAYMENT_STATUS, SUBSCRIPTION_STATUS, TRANSACTION_STATUS } from "../../../../constants/status/status";
import { getDetailsByEmail } from "../../../../services/common/commonFunction.service";
const stripe = require("stripe")(STRIPE_SECRET_KEY);
// const stripe = require("stripe")(STRIPE_SECRET_KEY);

export const memberCreateSubscription = async (req: Request, res: Response): Promise<any> => {
	try {
		const { subscription_id } = req.body;
		// The subscribing member is always the authenticated user, never an id from the body:
		// an unknown id used to turn the upsert filter into {} and overwrite someone else's subscription.
		const userDetails = await getDetailsByEmail(req.user?.email);
		if (!userDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({ message: MESSAGE.custom("Member not found!") });
		}
		const fetchSubscription = await SubscriptionModel.findById(subscription_id).lean();
		if (!fetchSubscription) {
			return res.status(StatusCodes.NOT_FOUND).json({ message: MESSAGE.custom("Subscription plan not found!") });
		}
		// console.log("fetchSubscription", fetchSubscription);
		const price = fetchSubscription?.price ?? 0;
		const member_id = userDetails?._id;
		const memberSubscription = await MemberSubscriptionModel.findOneAndUpdate(
			{ member_id }, // Find by member_id
			{
				subscription_id: fetchSubscription?._id,
				price,
				status: "PENDING"
			},
			{ new: true, upsert: true } // Return the updated document, create if it doesn't exist
		);
		// console.log("member_id", member_id, price);

		let payment = null;
		if (member_id && price) {
			const processPaymentDetails = {
				memberId: member_id.toString(),
				subscription_id: subscription_id,
				amount: price as number,
				transaction_type: "DEBITED",
				message: "Your Amount Debited for Subscription"
			};
			// Process payment
			payment = await processPayment(
				member_id?.toString(), //memberId
				subscription_id, //orderId
				price as number, //amount
				"DEBITED", //transaction_status
				"Your Amount Debited for Subscription" //message
			);
			// console.log("payment", payment);
		}

		return res.status(StatusCodes.CREATED).json({
			message: MESSAGE.post.succ,
			result: { user_details: memberSubscription, payment }
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Subscription creation unsuccessful!"),
			error
		});
	}
};

export const userSubscriptionVerify = async (req: Request, res: Response): Promise<any> => {
	try {
		const subscription = await MemberSubscriptionModel.find().lean();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: subscription
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Total Member Subscription List fetched unsuccessful!"),
			error
		});
	}
};

// export const verifySubscriptionPaymentViaStripe = async (req: Request, res: Response): Promise<any> => {
// 	const { member_objectId, paymentIntent_id, payment_respons } = req.body;
// 	if (!paymentIntent_id) {
// 		return res.status(StatusCodes.UNPROCESSABLE_ENTITY).json({
// 			status: false,
// 			message: "Stripe order ID is required",
// 			data: {}
// 		});
// 	}
// 	try {
// 		// // Retrieve the Payment Intent from Stripe
// 		const paymentIntent = await verifyPaymentViaStripe(paymentIntent_id, member_objectId, payment_respons);

// 		console.log("paymentIntent-----", paymentIntent);

// 		// Check if the Payment Intent exists and is successful
// 		if (paymentIntent && paymentIntent.status === "succeeded") {
// 			const paymentData = {
// 				participant_payment_status: TRANSACTION_STATUS.success,
// 			};

// 			// verifyPaymentViaStripe(paymentIntent_id, member_objectId, payment_respons);
// 			const transaction_objectId = await TransactionModel.findOne({ payment_intent_id: paymentIntent_id, member_objectId: member_objectId }).lean();
// 			const status = "success";
// 			const transactionPayload = {
// 				transaction_objectId: transaction_objectId?._id,
// 				payment_status: status,
// 				respons_data: payment_respons || {}
// 			};

// 			const updatedMember = await MemberModel.findOneAndUpdate(
// 				{ _id: member_objectId }, // Query to find the document by id
// 				{ is_subscribe: true }, // Update operation
// 				{ new: true } // Option to return the updated document
// 			);
// 			const data = await transactionStatusUpdate(transactionPayload);
// return res.status(StatusCodes.OK).json({
// 	message: MESSAGE.custom("Subscription successful!"),
// 	result: data,
// 	member: updatedMember
// });
// 		}
// } catch (error) {
// 	console.log(error);
// 	return res.status(StatusCodes.BAD_REQUEST).json({
// 		message: MESSAGE.custom("Subscription fetch unsuccessful!"),
// 		error
// 	});
// }
// };

export const verifySubscriptionPaymentViaStripe = async (req: Request, res: Response): Promise<any> => {
	const { paymentIntent_id, payment_respons } = req.body;

	// Validate required fields
	if (!paymentIntent_id) {
		return res.status(StatusCodes.UNPROCESSABLE_ENTITY).json({
			status: false,
			message: "Stripe payment intent ID is required",
			data: {}
		});
	}

	const me = await getDetailsByEmail(req.user?.email);
	if (!me?._id) {
		return res.status(StatusCodes.UNAUTHORIZED).json({ status: false, message: "Member not found", data: {} });
	}
	if (req.body.member_objectId && String(req.body.member_objectId) !== String(me._id)) {
		return res
			.status(StatusCodes.FORBIDDEN)
			.json({ status: false, message: "Cannot verify another member's payment", data: {} });
	}
	const member_objectId = String(me._id);

	try {
		// Retrieve and verify the Payment Intent from Stripe
		const paymentIntent = await verifyPaymentViaStripe(paymentIntent_id, member_objectId, payment_respons);

		console.log("paymentIntent-----", paymentIntent);

		// Check if the Payment Intent exists and is successful
		if (!paymentIntent) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				status: false,
				message: "Payment intent not found",
				data: {}
			});
		}

		if (paymentIntent.status !== "succeeded") {
			return res.status(StatusCodes.BAD_REQUEST).json({
				status: false,
				message: `Payment not successful. Status: ${paymentIntent.status}`,
				data: paymentIntent
			});
		}

		// Find the transaction record
		const transaction = await TransactionModel.findOne({
			payment_intent_id: paymentIntent_id,
			member_objectId: member_objectId
		}).lean();

		if (!transaction) {
			return res.status(StatusCodes.NOT_FOUND).json({
				status: false,
				message: "Transaction record not found",
				data: {}
			});
		}

		// Idempotent: a payment intent can only activate a subscription once
		if (transaction.payment_status === TRANSACTION_STATUS.success) {
			return res.status(StatusCodes.OK).json({
				status: true,
				message: MESSAGE.custom("Subscription already verified!"),
				data: transaction
			});
		}

		// Prepare transaction update payload
		const transactionPayload = {
			transaction_objectId: transaction?._id ?? "",
			payment_status: PAYMENT_STATUS.paid,
			transaction_status: TRANSACTION_STATUS.success,
			respons_data: payment_respons || {}
		};

		//Update transaction status
		const updatedTransaction = await transactionStatusUpdate(transactionPayload);

		// Update member subscription status
		const updatedMember = await MemberModel.findOneAndUpdate(
			{ _id: member_objectId },
			{ is_subscribe: true },
			{ new: true }
		);

		if (!updatedMember) {
			return res.status(StatusCodes.NOT_FOUND).json({
				status: false,
				message: "Member not found",
				data: {}
			});
		}

		// Activate exactly the plan that was paid for (from the transaction, not the latest
		// "subscribe" call, which a client could have switched to a pricier plan in between)
		await MemberSubscriptionModel.findOneAndUpdate(
			{ member_id: me._id },
			{
				subscription_id: transaction.subscription_objectId,
				price: typeof paymentIntent.amount === "number" ? paymentIntent.amount / 100 : transaction.amount,
				status: SUBSCRIPTION_STATUS.approved
			},
			{ upsert: true }
		);

		// Return success response
		return res.status(StatusCodes.OK).json({
			status: true,
			message: MESSAGE.custom("Subscription successful!"),
			data: updatedTransaction,
			member: updatedMember
		});
	} catch (error) {
		console.log(error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Subscription fetch unsuccessful!"),
			error
		});
	}
};

export const cancelMemberSubscription = async (req: Request, res: Response): Promise<any> => {
	try {
		const me = await getDetailsByEmail(req.user?.email);
		if (!me?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				status: false,
				message: "Member not found"
			});
		}

		const currentSub = await MemberSubscriptionModel.findOne({ member_id: me._id }).lean();

		// If a Stripe recurring subscription ID was stored in latest transaction, cancel it cleanly
		const latestTx = await TransactionModel.findOne({ member_objectId: me._id }).sort({ _id: -1 }).lean();
		const stripeSubId =
			(latestTx as any)?.respons_data?.subscription || (latestTx as any)?.payment_data?.subscription;
		if (stripeSubId && typeof stripeSubId === "string" && stripeSubId.startsWith("sub_")) {
			try {
				await stripe.subscriptions.cancel(stripeSubId);
			} catch (stripeErr) {
				console.warn("Stripe subscription cancel skipped/failed:", stripeErr);
			}
		}

		let updatedSub = null;
		if (currentSub) {
			updatedSub = await MemberSubscriptionModel.findByIdAndUpdate(
				currentSub._id,
				{ status: SUBSCRIPTION_STATUS.cancelled },
				{ new: true }
			).lean();
		}

		const updatedMember = await MemberModel.findByIdAndUpdate(
			me._id,
			{ is_subscribe: false },
			{ new: true }
		).lean();

		return res.status(StatusCodes.OK).json({
			status: true,
			message: "Your recurring subscription has been cancelled.",
			result: {
				subscription: updatedSub,
				member: updatedMember
			}
		});
	} catch (error) {
		console.error("Error cancelling subscription:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			status: false,
			message: "Failed to cancel subscription",
			error
		});
	}
};

const calculateCycleEndDate = (startDateVal: any, cycle?: string): string => {
	const base = startDateVal ? new Date(startDateVal) : new Date();
	if (isNaN(base.getTime())) return "";
	const end = new Date(base.getTime());
	const upperCycle = String(cycle || "MONTHLY").toUpperCase();
	switch (upperCycle) {
		case "WEEKLY":
			end.setDate(end.getDate() + 7);
			break;
		case "FORTNIGHTLY":
			end.setDate(end.getDate() + 14);
			break;
		case "QUARTERLY":
			end.setMonth(end.getMonth() + 3);
			break;
		case "HALF_YEARLY":
			end.setMonth(end.getMonth() + 6);
			break;
		case "YEARLY":
			end.setFullYear(end.getFullYear() + 1);
			break;
		case "MONTHLY":
		default:
			end.setMonth(end.getMonth() + 1);
			break;
	}
	return end.toISOString();
};

export const getMemberSubscriptionHistory = async (req: Request, res: Response): Promise<any> => {
	try {
		const me = await getDetailsByEmail(req.user?.email);
		if (!me?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				status: false,
				message: "Member not found",
				result: { currentSubscription: null, history: [] }
			});
		}

		const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
		const limit = Math.max(1, parseInt(String(req.query.limit || "10"), 10) || 10);
		const skip = (page - 1) * limit;

		const currentSubscription = await MemberSubscriptionModel.findOne({ member_id: me._id })
			.populate({
				path: "subscription_id",
				model: "subscriptions",
				select: "_id name price cycles_for_subscription role_type description"
			})
			.lean();

		const totalItems = await TransactionModel.countDocuments({ member_objectId: me._id });

		const transactions = await TransactionModel.find({ member_objectId: me._id })
			.populate({
				path: "subscription_objectId",
				model: "subscriptions",
				select: "_id name price cycles_for_subscription role_type description"
			})
			.sort({ _id: -1 })
			.skip(skip)
			.limit(limit)
			.lean();

		let history = transactions.map((tx: any, idx: number) => {
			const isLatestOverall = page === 1 && idx === 0;
			const cycle = tx.subscription_objectId?.cycles_for_subscription || "MONTHLY";
			const startDate = tx.transaction_date || tx.createdAt || tx.updatedAt;
			const endDate = calculateCycleEndDate(startDate, cycle);

			const paymentSucceeded =
				tx.transaction_status === TRANSACTION_STATUS.success ||
				tx.payment_status === TRANSACTION_STATUS.success ||
				tx.payment_status === PAYMENT_STATUS.paid ||
				tx.respons_data?.status === "succeeded";

			let resolvedStatus = "PENDING";
			if (isLatestOverall && currentSubscription?.status === SUBSCRIPTION_STATUS.cancelled) {
				resolvedStatus = "CANCELLED";
			} else if (
				isLatestOverall &&
				currentSubscription?.status === SUBSCRIPTION_STATUS.approved &&
				"is_subscribe" in me &&
				me.is_subscribe
			) {
				resolvedStatus = "ACTIVE";
			} else if (paymentSucceeded) {
				resolvedStatus = "PAID";
			} else if (tx.payment_status === PAYMENT_STATUS.failed) {
				resolvedStatus = "FAILED";
			} else if (tx.transaction_status === TRANSACTION_STATUS.cancel) {
				resolvedStatus = "CANCELLED";
			}

			return {
				_id: tx._id,
				plan: tx.subscription_objectId || null,
				plan_name: tx.subscription_objectId?.name || "Subscription Plan",
				cycles: cycle,
				amount: tx.amount ?? tx.subscription_objectId?.price ?? 0,
				payment_intent_id: tx.payment_intent_id || "",
				payment_status: resolvedStatus,
				transaction_status: resolvedStatus,
				start_date: startDate,
				end_date: endDate,
				date: startDate,
				message: tx.message || ""
			};
		});

		// Fallback if member has a MemberSubscriptionModel record without TransactionModel entries
		let finalTotalItems = totalItems;
		if (totalItems === 0 && page === 1 && currentSubscription) {
			const subPlan = (currentSubscription as any).subscription_id;
			const cycle = subPlan?.cycles_for_subscription || "MONTHLY";
			const startDate =
				(currentSubscription as any).updatedAt ||
				(currentSubscription as any).createdAt ||
				new Date().toISOString();
			const endDate = calculateCycleEndDate(startDate, cycle);
			const subStatus =
				currentSubscription.status === SUBSCRIPTION_STATUS.approved
					? ("is_subscribe" in me ? me.is_subscribe : false)
						? "ACTIVE"
						: "PAID"
					: currentSubscription.status || "PENDING";

			history = [
				{
					_id: currentSubscription._id,
					plan: subPlan || null,
					plan_name: subPlan?.name || "Subscription Plan",
					cycles: cycle,
					amount: currentSubscription.price ?? subPlan?.price ?? 0,
					payment_intent_id: "",
					payment_status: subStatus,
					transaction_status: subStatus,
					start_date: startDate,
					end_date: endDate,
					date: startDate,
					message: "Membership subscription"
				}
			];
			finalTotalItems = 1;
		}

		const totalPages = Math.max(1, Math.ceil(finalTotalItems / limit));

		return res.status(StatusCodes.OK).json({
			status: true,
			message: MESSAGE.get.succ,
			result: {
				currentSubscription,
				history,
				pagination: {
					totalItems: finalTotalItems,
					totalPages,
					currentPage: page,
					limit
				}
			}
		});
	} catch (error) {
		console.error("Error fetching subscription history:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			status: false,
			message: "Failed to fetch subscription history",
			error
		});
	}
};
