import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import PrelaunchWaitlistModel from "../../../../../model/marketing/prelaunch.model";
import { prelaunchWaitlistValidator } from "../../../validators/markiting/prelaunch.validator";
import { MESSAGE } from "../../../../../constants/message";

/**
 * POST /api/v1/cms/prelaunch/register
 * Public endpoint to register a user on the RentMatch prelaunch waitlist.
 */
export const registerPrelaunch = async (req: Request, res: Response): Promise<any> => {
	const { error, value } = prelaunchWaitlistValidator.validate(req.body, {
		abortEarly: true,
		stripUnknown: true
	});

	if (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: error.details[0]?.message || "Invalid waitlist submission."
		});
	}

	const normalizedEmail = String(value.email).trim().toLowerCase();

	try {
		const existing = await PrelaunchWaitlistModel.findOne({ email: normalizedEmail })
			.select("first_name email role suburb state waitlist_position createdAt")
			.lean();

		if (existing) {
			return res.status(StatusCodes.CONFLICT).json({
				message: "This email is already on the RentMatch waitlist.",
				result: {
					id: existing._id,
					first_name: existing.first_name,
					email: existing.email,
					role: existing.role,
					suburb: existing.suburb,
					state: existing.state,
					waitlist_position: existing.waitlist_position,
					createdAt: existing.createdAt,
					already_registered: true
				}
			});
		}

		// Compute next sequential waitlist spot
		const lastEntry = await PrelaunchWaitlistModel.findOne()
			.sort({ waitlist_position: -1 })
			.select("waitlist_position")
			.lean();

		const nextPosition = (lastEntry?.waitlist_position ?? 0) + 1;

		const created = await PrelaunchWaitlistModel.create({
			role: value.role,
			first_name: value.first_name,
			email: normalizedEmail,
			suburb: value.suburb,
			state: value.state,
			agreed_to_privacy: value.agreed_to_privacy,
			waitlist_position: nextPosition,
			source: value.source || "prelaunch-landing-page",
			status: "registered"
		});

		return res.status(StatusCodes.CREATED).json({
			message: "Successfully joined the RentMatch waitlist!",
			result: {
				id: created._id,
				first_name: created.first_name,
				email: created.email,
				role: created.role,
				suburb: created.suburb,
				state: created.state,
				waitlist_position: created.waitlist_position,
				status: created.status,
				createdAt: created.createdAt
			}
		});
	} catch (err: any) {
		if (err?.code === 11000) {
			return res.status(StatusCodes.CONFLICT).json({
				message: "This email is already on the RentMatch waitlist."
			});
		}
		console.error("[registerPrelaunch]", err);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			message: MESSAGE.post.fail || "Unable to save your waitlist registration right now."
		});
	}
};

/**
 * GET /api/v1/cms/prelaunch/stats
 * Public lightweight endpoint returning waitlist registration counts.
 */
export const getPrelaunchStats = async (_req: Request, res: Response): Promise<any> => {
	try {
		const [total, roleBuckets] = await Promise.all([
			PrelaunchWaitlistModel.countDocuments(),
			PrelaunchWaitlistModel.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }])
		]);

		const byRole: Record<string, number> = {
			renter: 0,
			landlord: 0,
			agent: 0
		};
		for (const bucket of roleBuckets) {
			if (bucket?._id && bucket._id in byRole) {
				byRole[bucket._id] = bucket.count;
			}
		}

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: { total, byRole }
		});
	} catch (err) {
		console.error("[getPrelaunchStats]", err);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			message: MESSAGE.get.fail
		});
	}
};

/**
 * GET /api/v1/cms/prelaunch/list
 * Admin endpoint to view/filter prelaunch waitlist registrations.
 */
export const listPrelaunchRegistrations = async (req: Request, res: Response): Promise<any> => {
	try {
		const page = Math.max(1, Number(req.query.page) || 1);
		const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
		const skip = (page - 1) * limit;

		const filter: Record<string, any> = {};
		if (req.query.role && ["renter", "landlord", "agent"].includes(String(req.query.role))) {
			filter.role = String(req.query.role);
		}
		if (req.query.state) {
			filter.state = String(req.query.state).toUpperCase();
		}
		if (req.query.search) {
			const q = String(req.query.search).trim();
			filter.$or = [
				{ first_name: { $regex: q, $options: "i" } },
				{ email: { $regex: q, $options: "i" } },
				{ suburb: { $regex: q, $options: "i" } }
			];
		}

		const [items, total] = await Promise.all([
			PrelaunchWaitlistModel.find(filter)
				.sort({ createdAt: -1 })
				.skip(skip)
				.limit(limit)
				.lean(),
			PrelaunchWaitlistModel.countDocuments(filter)
		]);

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: {
				items,
				pagination: {
					page,
					limit,
					total,
					totalPages: Math.ceil(total / limit)
				}
			}
		});
	} catch (err) {
		console.error("[listPrelaunchRegistrations]", err);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			message: MESSAGE.get.fail
		});
	}
};
