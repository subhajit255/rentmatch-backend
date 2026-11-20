// import { ObjectId } from "mongoose";
// import walletModel from "../../model/wallet.model";
// import purchaseModel from "../../model/purchase.model";
// import { createWallet } from "../transaction/wallet.service";
// import { TRANSACTION_STATUS } from "../../constants/customerStatus/employeeStatus";
// import rewardsModel from "../../model/rewards.model";
// import { notification } from "../notification/notification.service";
// export const deviedMemberGIfts = async (dogId: string, raceId: ObjectId, description: string) => {
// 	try {
// 		// Fetch all purchases
// 		const purchases = await purchaseModel.find();
// 		// Initialize result arrays
// 		const results: any[] = [];
// 		const rewardTypes: any[] = [];
// 		// Process each purchase
// 		const membersWithPurchases = await Promise.all(
// 			purchases.map(async (purchase) => {
// 				const memberId = purchase.member_ObjectId;

// 				const notificationPayload = {
// 					title: "Gift",
// 					message: `You have received a gift ${description}`,
// 					member_id: memberId
// 				};
// 				await notification(notificationPayload);
// 				// Create reward type object for each member
// 				const rewardType = {
// 					member_Object_id: memberId,
// 					description: description
// 				};
// 				rewardTypes.push(rewardType);
// 				// Prepare result for this purchase
// 				const purchaseResult = {
// 					_id: purchase._id,
// 					member_ObjectId: memberId,
// 					orders: purchase.orders, // Include all orders for the member
// 					totalUnits: purchase.orders.length, // Total units based on orders
// 					earnedPoints: 0, // Calculate as needed
// 					memberWallet: 0 // Ensure this is a number
// 				};
// 				results.push(purchaseResult);
// 				return purchaseResult; // Return the purchase result
// 			})
// 		);
// 		// Create the reward record
// 		const rewardRecord = {
// 			race_object_id: raceId, // Ensure this is a valid ObjectId if required
// 			dog_object_id: dogId, // Ensure dogId is provided here
// 			reward_types: "GIFTS",
// 			member: rewardTypes
// 		};
// 		const createdReward = await rewardsModel.create(rewardRecord);
// 		// Filter out null values from the results (if any)
// 		const filteredResults = membersWithPurchases.filter((result) => result !== null);

// 		return { results: filteredResults, rewards: rewardTypes };
// 	} catch (error) {
// 		console.error("Error in deviedMemberGIfts:", error);
// 		throw new Error("Failed to process member gifts.");
// 	}
// };
// export const deviedMemberWinPrice = async (winPoints: number, dogId: string, raceId: ObjectId) => {
// 	try {
// 		// Fetch all purchase records
// 		const purchases = await purchaseModel.find();
// 		// Initialize result arrays
// 		const results: any[] = [];
// 		const rewardTypes: any[] = [];
// 		// Process purchases
// 		const membersWithDog = await Promise.all(
// 			purchases.map(async (purchase) => {
// 				// Filter matching orders for the given dogId
// 				const matchingOrders = purchase.orders.filter((order) => order.dog_ObjectId.toString() === dogId);
// 				if (matchingOrders.length === 0) return null;
// 				// Calculate total units for the matched orders
// 				const totalUnitQty = matchingOrders.reduce((sum, order) => sum + order.unit_qty, 0);
// 				const earnedPoints = totalUnitQty * winPoints;
// 				const memberId = purchase.member_ObjectId;


// 				// Fetch or create member wallet
// 				let memberWallet =
// 					(await walletModel.findOne({ member_id: memberId })) ||
// 					(await createWallet({
// 						member_id: memberId,
// 						amount: 0.0,
// 						status: TRANSACTION_STATUS.success
// 					}));
// 				if (!memberWallet) {
// 					throw new Error(`Failed to create wallet for member ${memberId}`);
// 				}
// 				const memberPreWallet = memberWallet.amount ?? 0; // Default to 0 if null
// 				// Update wallet balance by adding earned points
// 				memberWallet.amount = (memberWallet.amount ?? 0) + earnedPoints; // Default to 0 if null
// 				await memberWallet.save();
// 				// Prepare reward type object
// 				const rewardType = {
// 					member_Object_id: memberId,
// 					unit_qty: totalUnitQty,
// 					unit_point: winPoints,
// 					per_unit_point: earnedPoints,
// 					previous_wallet_balance: memberPreWallet,
// 					after_wallet_balance: memberWallet.amount // This should now be a number
// 				};
// 				const notificationPayload = {
// 					title: "Points",
// 					message: `You have received a Points ${winPoints} for your purchase of ${totalUnitQty} units.`,
// 					member_id: memberId
// 				};

// 				await notification(notificationPayload);

// 				rewardTypes.push(rewardType);
// 				// Prepare result for this purchase
// 				const purchaseResult = {
// 					_id: purchase._id,
// 					member_ObjectId: memberId,
// 					orders: matchingOrders,
// 					totalUnits: totalUnitQty,
// 					earnedPoints: earnedPoints,
// 					memberWallet: memberWallet.amount // This should now be a number
// 				};
// 				results.push(purchaseResult);
// 				return purchaseResult; // Return the purchase result
// 			})
// 		);
// 		const rewardRecord = {
// 			race_object_id: raceId, // Ensure this is a valid ObjectId if required
// 			dog_object_id: dogId,
// 			reward_types: "POINTS", // Add a meaningful description if needed
// 			points: winPoints,
// 			member: rewardTypes
// 		};
// 		const createdReward = await rewardsModel.create(rewardRecord);
// 		// Filter out null values from the results
// 		const filteredResults = membersWithDog.filter((result) => result !== null);
// 		return { results: filteredResults, rewards: rewardTypes }; // Return both results and rewards
// 	} catch (error) {
// 		console.error("Error in deviedMemberWinPrice:", error);
// 		throw new Error("Failed to process member win price.");
// 	}
// };

// export const getDogIdWiseMemberList = async (dogId: string) => {
// 	// Fetch all purchase records
// 	const purchases = await purchaseModel.find().populate(["member_ObjectId"]).sort({ _id: -1 }).lean();
// 	// Process purchases
// 	const membersWithDog = await Promise.all(
// 		purchases.map(async (purchase) => {
// 			// Filter matching orders for the given dogId
// 			const matchingOrders = purchase.orders.filter((order) => order.dog_ObjectId.toString() === dogId);
// 			if (matchingOrders.length === 0) return null;
// 			const totalUnitQty = matchingOrders.reduce((sum, order) => sum + order.unit_qty, 0);
// 			// Return structured member data
// 			return {
// 				_id: purchase._id,
// 				member_ObjectId: purchase.member_ObjectId,
// 				totalUnits: totalUnitQty
// 			};
// 		})
// 	);
// 	const filteredMembers = membersWithDog.filter((member) => member !== null);
// 	return filteredMembers;
// };
