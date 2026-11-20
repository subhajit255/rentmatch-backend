import exp from "node:constants";
import { getCurrentMongoDBFormattedDate } from "../date/date.service";
import { transaction } from "../transaction/transaction.service";
import { STRIPE_SECRET_KEY } from "../../config/config";
const stripe = require("stripe")(STRIPE_SECRET_KEY);


export const processPayment = async (
	memberId: string,
	subscription_id: string,
	amount: number,
	transaction_type: string,
	message: string
): Promise<any> => {
	// Validate amount
	if (amount <= 0) {
		throw new Error("Amount must be greater than zero.");
	}
	// console.log("memberId", memberId);
	const paymentIntent = await stripe.paymentIntents.create({
		amount: Math.round(amount * 100), // Convert amount to cents (Stripe rejects fractional cents, e.g. 9.99 * 100)
		currency: "usd",
		metadata: { type: "card" },
		automatic_payment_methods: {
			enabled: true
		}
	});

	console.log("paymentIntent", paymentIntent);
	const transactionPayload = {
		payment_intent_id: paymentIntent.id,
		member_objectId: memberId,
		subscription_objectId: subscription_id,
		amount: amount,
		transaction_type: transaction_type,
		payment_type: "card",
		transaction_date: getCurrentMongoDBFormattedDate(),
		payment_data: paymentIntent,
		message: message
	};

	console.log("transactionPayload", transactionPayload);
	const result = await transaction(transactionPayload);
	return result;
};

export const verifyPaymentViaStripe = async (paymentIntentId: string, member_id: string, transactionPayload: any) => {
	try {
		const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
		return paymentIntent;
	} catch (error) {
		throw new Error("Failed to retrieve payment intent");
	}
}