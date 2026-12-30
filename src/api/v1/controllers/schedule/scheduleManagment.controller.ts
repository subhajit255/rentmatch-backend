import { Request, Response } from "express";
import { MESSAGE } from "../../../../constants/message";
import { StatusCodes } from "http-status-codes";
import ScheduleModel from "../../../../model/models/service/schedule/schedule.model";
import { getDetailsByEmail } from "../../../../services/common/commonFunction.service";
import PropertyModel from "../../../../model/models/propertyModel/Property.model";
import mongoose from "mongoose";
import { ROLES } from "../../../../constants/roles/roles";
import { REQUEST_STATUS } from "../../../../constants/status/status";
import { notifyUsers } from "../../../../services/notification/notification/notification.service";

// Restricts schedule queries to ones the current user takes part in (admins see all).
// Returns null when the user can't be resolved.
const participantFilter = async (req: Request): Promise<Record<string, unknown> | null> => {
	if (req.user?.role === ROLES.super_admin || req.user?.role === ROLES.admin) return {};
	const me = await getDetailsByEmail(req.user?.email);
	if (!me?._id) return null;
	return { $or: [{ visitor_id: me._id }, { receiver_id: me._id }, { created_by: me._id }] };
};

export const createSchedule = async (req: Request, res: Response): Promise<any> => {
	const {
		property_object_id,
		date, time, discription } = req.body;

	const userDetails = await getDetailsByEmail(req.user.email);
	if (!userDetails?._id) {
		return res.status(StatusCodes.UNAUTHORIZED).json({ message: MESSAGE.custom("User not found!") });
	}

	if (!property_object_id || !mongoose.isValidObjectId(property_object_id)) {
		return res.status(StatusCodes.BAD_REQUEST).json({ message: MESSAGE.custom("Invalid property id!") });
	}
	const findProperty = await PropertyModel.findById(property_object_id).lean();
	// without these the upsert filter would shrink to { property_object_id } and overwrite another visitor's schedule
	if (!findProperty?.created_by) {
		return res.status(StatusCodes.NOT_FOUND).json({ message: MESSAGE.custom("Property not found!") });
	}
	try {
		const memberSubscription = await ScheduleModel.findOneAndUpdate({
			visitor_id: userDetails?._id, // tanent
			receiver_id: findProperty?.created_by,// owner,manager
			property_object_id,
		}, {
			date,
			time,
			discription,
			created_by: userDetails?._id,
			// requesting again (e.g. after a rejection) starts a fresh request
			status: REQUEST_STATUS.pending
		}, { upsert: true, new: true }).sort({ createdAt: -1 }).lean();

		if (findProperty?.created_by) {
			const propName = (findProperty as any)?.property_details?.basic?.property_name || "a property";
			const visitorName =
				[userDetails?.first_name, userDetails?.last_name].filter(Boolean).join(" ").trim() ||
				userDetails?.user_name ||
				"A tenant";
			await notifyUsers({
				userIds: [findProperty.created_by],
				title: "New Inspection Request",
				message: `${visitorName} requested an inspection for ${propName}${date ? ` on ${date}` : ""}${time ? ` at ${time}` : ""}.`,
				clickUrl: "/inspections",
				data: {
					type: "INSPECTION_REQUEST",
					propertyId: String(property_object_id)
				}
			});
		}

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: memberSubscription
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};


export const scheduleListDatewise = async (req: Request, res: Response): Promise<any> => {
	const { date } = req.params;
	const userDetails = await getDetailsByEmail(req.user.email);

	try {
		// Parse the input date
		const [year, month] = date.split('-');

		// Validate year and month
		if (!year || !month || isNaN(parseInt(year)) || isNaN(parseInt(month))) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: "Invalid date format. Please use yyyy-mm-dd"
			});
		}

		// Create start and end dates for the month
		const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
		const endDate = new Date(parseInt(year), parseInt(month), 1);

		const scheduleList = await ScheduleModel.find({
			date: {
				$gte: startDate,
				$lt: endDate
			},
			visitor_id: userDetails?._id
		}).sort({ createdAt: -1 }).lean();

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: scheduleList,

		});
	} catch (error) {
		console.error("Error in scheduleListDatewise:", error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error: error instanceof Error ? error.message : "Unknown error occurred"
		});
	}
}


// export const scheduleListDatewise = async (req: Request, res: Response): Promise<any> => {
// 	const { date } = req.params;
// 	const userDetails = await getDetailsByEmail(req.user.email);

// 	try {
// 		// Check if userDetails exists
// 		if (!userDetails?._id) {
// 			return res.status(StatusCodes.UNAUTHORIZED).json({
// 				message: "User not found or unauthorized"
// 			});
// 		}

// 		// Parse the input date
// 		const [year, month] = date.split('-');

// 		// Validate year and month
// 		if (!year || !month || isNaN(parseInt(year)) || isNaN(parseInt(month))) {
// 			return res.status(StatusCodes.BAD_REQUEST).json({
// 				message: "Invalid date format. Please use yyyy-mm-dd"
// 			});
// 		}

// 		// Create start and end dates for the month
// 		const startDate = new Date(parseInt(year), parseInt(month) - 1, 1);
// 		const endDate = new Date(parseInt(year), parseInt(month), 1);

// 		// Query with null checks for required fields
// 		const scheduleList = await ScheduleModel.find({
// 			date: {
// 				$gte: startDate,
// 				$lt: endDate
// 			},
// 			visitor_id: { $ne: null },
// 			receiver_id: { $ne: null },
// 			property_object_id: { $ne: null },
// 			_id: userDetails._id // Use _id instead of visitor_id
// 		}).sort({ createdAt: -1 }).lean();

// 		// Optional: Filter out any records that might have null values (additional safety)
// 		const validatedScheduleList = scheduleList.filter(item =>
// 			item.visitor_id && item.receiver_id && item.property_object_id
// 		);

// 		return res.status(StatusCodes.OK).json({
// 			message: MESSAGE.get.succ,
// 			result: validatedScheduleList,
// 			month: parseInt(month),
// 			year: parseInt(year),
// 			count: validatedScheduleList.length
// 		});
// 	} catch (error) {
// 		console.error("Error in scheduleListDatewise:", error);
// 		return res.status(StatusCodes.BAD_REQUEST).json({
// 			message: MESSAGE.error,
// 			error: error instanceof Error ? error.message : "Unknown error occurred"
// 		});
// 	}
// }

export const scheduleList = async (req: Request, res: Response): Promise<any> => {
	const { type } = req.params;
	const userDetails = await getDetailsByEmail(req.user.email);

	let query: { [key: string]: any } = {};
	if (type) {
		query[`${type}_id`] = userDetails?._id; //visitor,receiver
	}
	try {
		// Assuming Mongoose v6/v7 and valid refs for the paths below
		const scheduleList = await ScheduleModel.find(query)
			.populate({
				path: 'property_object_id',
				// Select only what you need from the property object
				select: [
					'_id',
					'property_id',
					'property_details.basic',
					'property_details.rent_details.weekly_rent_price',
					'property_details.documents' // select the ref field so we can populate it below
				].join(' '),
				populate: {
					// Now populate the nested reference for property type
					path: 'property_details.basic.property_type_id',
					select: [
						'property_type',
						'property_type_id',
						'property_type_name'
					].join(' ')
				}
			})
			.populate({
				path: 'visitor_id',
				// adjust these fields to your actual schema (example)
				// select: 'name email phone' // or leave empty to get full doc
			})
			.populate({
				path: 'receiver_id',
				// adjust these fields to your actual schema (example)
				// select: 'name email phone'
			}).sort({ createdAt: -1 })
			.lean()
			.exec();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: scheduleList
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const scheduleDetails = async (req: Request, res: Response): Promise<any> => {
	try {
		const scheduleDetails = await ScheduleModel.findById(req.params.id).lean();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: scheduleDetails
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const deleteSchedule = async (req: Request, res: Response): Promise<any> => {
	// route is /schedule/:id — reading `deleteId` left the filter empty and deleted a random schedule
	const { id } = req.params;
	try {
		if (!id || !mongoose.isValidObjectId(id)) {
			return res.status(StatusCodes.BAD_REQUEST).json({ message: MESSAGE.custom("Invalid schedule id!") });
		}
		const access = await participantFilter(req);
		if (!access) {
			return res.status(StatusCodes.UNAUTHORIZED).json({ message: MESSAGE.custom("User not found!") });
		}
		const scheduleDetails = await ScheduleModel.findOneAndDelete({ _id: id, ...access }).lean();
		if (!scheduleDetails) {
			return res.status(StatusCodes.NOT_FOUND).json({ message: MESSAGE.custom("Schedule not found!") });
		}
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.delete.succ,
			result: scheduleDetails
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const updateSchedule = async (req: Request, res: Response): Promise<any> => {
	const { id } = req.params;
	const { status, date } = req.body;
	try {
		const scheduleDetails = await ScheduleModel.findByIdAndUpdate({ _id: id }, { status, date: date }, { new: true }).lean();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.put.succ,
			result: scheduleDetails
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const scheduleByProperty = async (req: Request, res: Response): Promise<any> => {
	// route is /schedule/property/:id
	const { id: propertyObjectId } = req.params;
	try {
		if (!propertyObjectId || !mongoose.isValidObjectId(propertyObjectId)) {
			return res.status(StatusCodes.BAD_REQUEST).json({ message: MESSAGE.custom("Invalid property id!") });
		}
		const access = await participantFilter(req);
		if (!access) {
			return res.status(StatusCodes.UNAUTHORIZED).json({ message: MESSAGE.custom("User not found!") });
		}
		const scheduleDetails = await ScheduleModel.find({ property_object_id: propertyObjectId, ...access }).sort({ createdAt: -1 }).lean();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: scheduleDetails
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const scheduleByVisitor = async (req: Request, res: Response): Promise<any> => {
	const { visitorId } = req.params;
	try {
		const scheduleDetails = await ScheduleModel.find({ visitor_id: visitorId, date: { $gte: new Date() } }).sort({ createdAt: -1 }).lean();
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: scheduleDetails
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const scheduleAcceptedRejected = async (req: Request, res: Response): Promise<any> => {
	const {
		status, property_object_id, reasons
	} = req.body;
	const schedule_object_id = req.params.id;

	const userDetails = await getDetailsByEmail(req.user.email);
	const accepted_rejected_by = userDetails?._id;

	try {
		const updateSchedule = await ScheduleModel.findByIdAndUpdate(
			{ _id: schedule_object_id, property_object_id },
			{ status: status, accepted_rejected_by, reasons },
			{ new: true }).lean();

		if (updateSchedule?.visitor_id) {
			const upperStatus = String(status || "").toUpperCase();
			const statusText =
				upperStatus === "ACCEPTED" || upperStatus === "APPROVED"
					? "accepted"
					: upperStatus === "REJECTED"
						? `rejected${reasons ? `: ${reasons}` : ""}`
						: upperStatus.toLowerCase() || "updated";
			await notifyUsers({
				userIds: [updateSchedule.visitor_id],
				title: "Inspection Update",
				message: `Your inspection request has been ${statusText}.`,
				clickUrl: "/inspections",
				data: {
					type: "INSPECTION_STATUS",
					scheduleId: String(updateSchedule._id),
					status: upperStatus
				}
			});
		}

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: updateSchedule
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

// export const scheduleByReceiver = async (req: Request, res: Response): Promise<any> => {
// 	const { receiverId } = req.params;
// 	try {
// 		const scheduleDetails = await ScheduleModel.find({ receiver_id: receiverId }).sort({ createdAt: -1 }).lean();
// 		return res.status(StatusCodes.OK).json({
// 			message: MESSAGE.get.succ,
// 			result: scheduleDetails
// 		});
// 	} catch (error) {
// 		return res.status(StatusCodes.BAD_REQUEST).json({
// 			message: MESSAGE.error,
// 			error
// 		});
// 	}
// };
