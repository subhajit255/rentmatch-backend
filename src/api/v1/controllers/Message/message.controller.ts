import { Request, Response } from "express";
import MessageModel from "../../../../model/models/service/chat/messag.model";
import ChatUserPreferenceModel from "../../../../model/models/service/chat/chatUserPreference.model";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../constants/message";
import { get } from "axios";
import { getDetailsByEmail } from "../../../../services/common/commonFunction.service";
import { notifyUsers } from "../../../../services/notification/notification/notification.service";


// export const addMessage = async (req: Request, res: Response): Promise<any> => {
// 	const userDetails = await getDetailsByEmail(req.user.email);
// 	const { receiver, content } = req.body;
// 	console.log("userDetails", userDetails);

// 	try {
// 		const result = await MessageModel.create({
// 			sender: userDetails?._id,
// 			receiver: receiver,
// 			content: content
// 		});
// return res.status(StatusCodes.OK).json({
// 	message: MESSAGE.get.succ,
// 	result: result
// });
// 	} catch (error) {
// 		return res.status(StatusCodes.BAD_REQUEST).json({
// 			message: MESSAGE.get.fail,
// 			error
// 		});
// 	}
// }

// export const listMessage = async (req: Request, res: Response): Promise<any> => {
// 	const userDetails = await getDetailsByEmail(req.user.email);
// 	const { reciver } = req.params;
// 	try {
// 		const result = await MessageModel.find({
// 			sender: userDetails?._id,
// 			reciver: reciver
// 		})
// 			.populate({ path: "sender" })
// 			.populate({ path: "reciver" }).lean();

// 		return res.status(StatusCodes.OK).json({
// 			message: MESSAGE.get.succ,
// 			result: result
// 		});
// 	} catch (error) {
// 		return res.status(StatusCodes.BAD_REQUEST).json({
// 			message: MESSAGE.get.fail,
// 			error
// 		});
// 	}
// }


// *******************************************************************

export const getMessages = async (req: Request, res: Response): Promise<any> => {
	const userDetails = await getDetailsByEmail(req.user.email);
	try {
		const { userId } = req.params;
		const currentUserId = userDetails?._id;

		if (!userId) {
			return res.status(400).json({ message: 'User ID is required' });
		}

		const messages = await MessageModel.find({
			$or: [
				{ sender: currentUserId, receiver: userId },
				{ sender: userId, receiver: currentUserId },
			],
		})
			.populate('sender', 'username email')
			.populate('receiver', 'username email')
			.populate({ path: 'property_id' })
			.sort({ createdAt: 1 });

		// 			.populate({
		//     path: 'property_id',
		//     select: '_id property_name property_image',
		//     // This will only populate when property_id is not null/undefined
		//     match: { _id: { $exists: true } }   // Optional: extra safety
		//   })
		//   .sort({ createdAt: 1 });
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: messages
		});
	} catch (error) {
		console.error('Get messages error:', error);
		res.status(500).json({ message: 'Server error' });
	}
};

export const sendMessage = async (req: Request, res: Response): Promise<any> => {
	const userDetails = await getDetailsByEmail(req.user.email);
	try {
		const { receiver, content, property_id } = req.body;
		const sender = userDetails?._id;

		if (!receiver || !content) {
			return res.status(400).json({ message: 'Receiver and content are required' });
		}

		const blockedPref = await ChatUserPreferenceModel.findOne({
			is_blocked: true,
			$or: [
				{ user_id: sender, target_user_id: receiver },
				{ user_id: receiver, target_user_id: sender }
			]
		}).lean();

		if (blockedPref) {
			return res.status(StatusCodes.FORBIDDEN).json({
				success: false,
				message: "Messaging is blocked between these users"
			});
		}
		const message = new MessageModel({
			sender,
			receiver,
			content,
			property_id
		});

		await message.save();
		await message.populate('sender', 'username email');
		await message.populate('receiver', 'username email');

		if (receiver && String(receiver) !== String(sender)) {
			const senderName =
				[userDetails?.first_name, userDetails?.last_name].filter(Boolean).join(" ").trim() ||
				userDetails?.user_name ||
				"Someone";
			const preview = String(content).trim().slice(0, 120);
			await notifyUsers({
				userIds: [receiver],
				title: `New message from ${senderName}`,
				message: preview,
				clickUrl: "/message",
				data: {
					type: "NEW_MESSAGE",
					senderId: String(sender || ""),
					messageId: String(message._id)
				}
			});
		}

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.post.succ,
			result: message
		});
	} catch (error) {
		console.error('Send message error:', error);
		res.status(500).json({ message: 'Server error' });
	}
};

export const markAsRead = async (req: Request, res: Response): Promise<any> => {
	const userDetails = await getDetailsByEmail(req.user.email);

	try {
		const { messageId } = req.params;

		const message = await MessageModel.findByIdAndUpdate(
			messageId,
			{ read: true },
			{ new: true }
		);

		if (!message) {
			return res.status(404).json({ message: 'Message not found' });
		}

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.post.succ,
			result: message
		});
	} catch (error) {
		console.error('Mark as read error:', error);
		res.status(500).json({ message: 'Server error' });
	}
};


export const getChatusersList = async (req: Request, res: Response): Promise<any> => {
	const userDetails = await getDetailsByEmail(req.user.email);// Replace with req.user._id or your user ID variable
	try {
		const userObjectId = userDetails?._id;

		const chatUsersList = await MessageModel.aggregate([
			{
				$match: {
					$or: [
						{ sender: userObjectId },
						{ receiver: userObjectId }
					]
				}
			},
			{ $sort: { createdAt: -1 } },
			{
				$addFields: {
					chatPartnerId: {
						$cond: [
							{ $eq: ["$sender", userObjectId] },
							"$receiver",
							"$sender"
						]
					}
				}
			},
			{
				$group: {
					_id: "$chatPartnerId",
					lastMessage: { $first: "$content" },
					lastMessageTime: { $first: "$createdAt" }
				}
			},
			{
				$lookup: {
					from: "members",
					localField: "_id",
					foreignField: "_id",
					as: "memberDetails" // This name must match below
				}
			},
			{ $unwind: "$memberDetails" },
			{
				$project: {
					_id: 0,
					userId: "$_id",
					// Correct way to join first and last name
					fullName: {
						$concat: ["$memberDetails.first_name", " ", "$memberDetails.last_name"]
					},
					email: "$memberDetails.email",
					role: "$memberDetails.role",
					profileImage: "$memberDetails.profile_image",
					lastMessage: 1,
					lastMessageTime: 1
				}
			},
			{ $sort: { lastMessageTime: -1 } }
		]);

		const [myPrefs, blockedMePrefs] = await Promise.all([
			ChatUserPreferenceModel.find({ user_id: userObjectId }).lean(),
			ChatUserPreferenceModel.find({ target_user_id: userObjectId, is_blocked: true }).select("user_id").lean()
		]);

		const myPrefMap = new Map(myPrefs.map((p: any) => [String(p.target_user_id), p]));
		const blockedByOtherSet = new Set(blockedMePrefs.map((p: any) => String(p.user_id)));

		const enrichedChatUsersList = chatUsersList.map((u: any) => {
			const partnerId = String(u.userId);
			const pref: any = myPrefMap.get(partnerId);
			return {
				...u,
				is_muted: Boolean(pref?.is_muted),
				is_blocked: Boolean(pref?.is_blocked),
				blocked_by_other: blockedByOtherSet.has(partnerId)
			};
		});

		// Return the response
		return res.status(200).json({
			success: true,
			message: "Chat users retrieved successfully",
			data: enrichedChatUsersList
		});

	} catch (error) {
		console.error("Error fetching chat users:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error"
		});
	}
};

// export const getChatusersList = async (req: Request, res: Response): Promise<any> => {
// 	const userDetails = await getDetailsByEmail(req.user.email);
// 	try {

// 		const chatUsersList = await MessageModel.aggregate([
// 			{
// 				$match: { sender: userDetails?._id }
// 			},
// 			{
// 				$group: {
// 					_id: { sender: '$sender', receiver: '$receiver' },
// 					count: { $sum: 1 }
// 				}
// 			},
// 			{
// 				$lookup: {
// 					from: 'members', // Collection name for members
// 					localField: '_id.sender', // Use the sender from the grouped _id
// 					foreignField: '_id', // Assuming '_id' is the field in members collection
// 					as: 'sender'
// 				}
// 			},
// 			{
// 				$lookup: {
// 					from: 'members', // Collection name for members
// 					localField: '_id.receiver', // Use the receiver from the grouped _id
// 					foreignField: '_id', // Assuming '_id' is the field in members collection
// 					as: 'receiver'
// 				}
// 			},
// 			{
// 				$project: {
// 					_id: 0,
// 					sender: { $arrayElemAt: ['$sender', 0] }, // Get the first element from the array
// 					receiver: { $arrayElemAt: ['$receiver', 0] }, // Get the first element from the array
// 					count: 1
// 				}
// 			}
// 		]).exec();

// 		const result = await Promise.all(chatUsersList.map(async (item) => {
// 			return await MessageModel.findOne({ _id: item._id })
// 				.populate('sender', 'username email') // Assuming 'username' and 'email' are fields in the members collection
// 				.populate('receiver', 'username email') // Assuming 'username' and 'email' are fields in the members collection
// 				.lean();
// 		}));



// 		console.log("result", result);


// 		// const chatUsersList = await MessageModel.aggregate([
// 		// 	{
// 		// 		$match: { sender: userDetails?._id }
// 		// 	},
// 		// 	{
// 		// 		$group: {
// 		// 			_id: { sender: '$sender', receiver: '$receiver' },
// 		// 			count: { $sum: 1 }
// 		// 		}
// 		// 	},
// 		// 	{
// 		// 		$project: {
// 		// 			_id: 0,
// 		// 			sender: { $lookup: { from: 'User', localField: '_id', foreignField: 'sender', as: 'sender' } },
// 		// 			receiver: { $lookup: { from: 'User', localField: '_id', foreignField: 'receiver', as: 'receiver' } },
// 		// 			count: 1
// 		// 		}
// 		// 	}
// 		// ]).exec(); // add .exec() to execute the aggregation

// 		// const result = await Promise.all(chatUsersList.map(async (item) => {
// 		// 	return await MessageModel.findOne({ _id: item._id }).populate('sender', 'username email').populate('receiver', 'username email').lean();
// 		// }));


// 		return res.status(StatusCodes.OK).json({
// 			message: MESSAGE.get.succ,
// 			result: result
// 		});
// 	} catch (error) {
// 		return res.status(StatusCodes.BAD_REQUEST).json({
// 			message: MESSAGE.get.fail,
// 			error
// 		});
// 	}
// };

// export const getChatusersList = async (req: Request, res: Response): Promise<any> => {
// 	const userDetails = await getDetailsByEmail(req.user.email);// Replace with req.user._id or your user ID variable
// 	try {
// 		const userId = userDetails?._id;
// 		const chatUsersList = await MessageModel.aggregate([
// 			{
// 				// 1. Get all messages where user is sender OR receiver
// 				$match: {
// 					$or: [
// 						{ sender: userId },
// 						{ receiver: userId }
// 					]
// 				}
// 			},
// 			{
// 				// 2. Sort by latest message first
// 				$sort: { createdAt: -1 }
// 			},
// 			{
// 				// 3. Determine who the "other" person is
// 				$addFields: {
// 					chatPartnerId: {
// 						$cond: [
// 							{ $eq: ["$sender", userId] },
// 							"$receiver",
// 							"$sender"
// 						]
// 					}
// 				}
// 			},
// 			{
// 				// 4. Group by partner to get unique conversation threads
// 				$group: {
// 					_id: "$chatPartnerId",
// 					lastMessage: { $first: "$content" },
// 					lastMessageTime: { $first: "$createdAt" },
// 					unreadCount: {
// 						$sum: {
// 							$cond: [
// 								{
// 									$and: [
// 										{ $eq: ["$receiver", userId] },
// 										{ $eq: ["$isRead", false] } // Optional: if you have an isRead field
// 									]
// 								},
// 								1, 0
// 							]
// 						}
// 					}
// 				}
// 			},
// 			{
// 				// 5. Join with members collection
// 				$lookup: {
// 					from: "members", // Ensure this matches your DB collection name
// 					localField: "_id",
// 					foreignField: "_id",
// 					as: "memberInfo"
// 				}
// 			},
// 			{ $unwind: "$memberInfo" },
// 			{
// 				// 6. Project final shape
// 				$project: {
// 					_id: 0,
// 					partnerId: "$_id",
// 					username: "$memberInfo.username",
// 					email: "$memberInfo.email",
// 					profileImage: "$memberInfo.profileImage", // Optional
// 					lastMessage: 1,
// 					lastMessageTime: 1,
// 					unreadCount: 1
// 				}
// 			},
// 			{ $sort: { lastMessageTime: -1 } }
// 		]);

// 		// Sending the Response
// 		return res.status(200).json({
// 			success: true,
// 			message: "Chat list retrieved successfully",
// 			data: chatUsersList
// 		});

// 	} catch (error) {
// 		console.error("Error fetching chat list:", error);
// 		return res.status(500).json({
// 			success: false,
// 			message: "Internal server error"
// 		});
// 	}
// };