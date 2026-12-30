import e, { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../constants/message";
import { findEmailToUserDetails, getDetailsByEmail } from "../../../../services/common/commonFunction.service";
import { ROLES } from "../../../../constants/roles/roles";
import PropatyPostModel from "../../../../model/models/propertyModel/propertyPostModel/propatyPost.model";
import RequestPropertyPostModel from "../../../../model/models/propertyModel/propertyPostModel/requestPropertyPost.model";
import {
	advancedFilterPaginate,
	advancedFilterPaginateaa,
	paginateAndSort,
	paginateQuery
} from "../../../../services/common/paginate.service";
import mongoose from "mongoose";
import { PROPERTY_POST_STATUS, STATUS } from "../../../../constants/status/status";
import { notifyUsers } from "../../../../services/notification/notification/notification.service";
import { findRequestPropertyPost, normalizeAmenities } from "../../../../utils/helper";
import { log } from "node:console";
import { get } from "axios";
import WishlistPostModel from "../../../../model/models/propertyModel/WishlistPostModel.model";
import { populate } from "dotenv";

// Filter for a post owned by the current tenant; null for a missing/invalid id
// (Mongoose drops `_id: undefined`, which would otherwise match an arbitrary post).
const redactTenantIdentity = (createdBy: any) => {
	if (!createdBy || typeof createdBy !== "object") return createdBy;
	return {
		_id: createdBy._id,
		user_name: createdBy.user_name,
		member_id: createdBy.member_id,
		role: createdBy.role,
		city: createdBy.city,
		state: createdBy.state,
		zip: createdBy.zip,
		gender: createdBy.gender
	};
};

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const autoCloseInactivePosts = async (ownerId?: any): Promise<void> => {
	const oneWeekAgo = new Date(Date.now() - ONE_WEEK_MS);
	const candidateFilter: Record<string, any> = {
		status: STATUS.active,
		created_date: { $lte: oneWeekAgo },
		$or: [
			{ last_activity_at: { $lte: oneWeekAgo } },
			{ last_activity_at: { $exists: false }, updatedAt: { $lte: oneWeekAgo } },
			{ last_activity_at: null, updatedAt: { $lte: oneWeekAgo } }
		]
	};
	if (ownerId) {
		candidateFilter.created_by = ownerId;
	}

	const candidates = await PropatyPostModel.find(candidateFilter).select("_id").lean();
	if (!candidates.length) return;

	const candidateIds = candidates.map((doc: any) => doc._id);
	const activePostIds = await RequestPropertyPostModel.distinct("property_post_object_id", {
		property_post_object_id: { $in: candidateIds }
	});
	const activeSet = new Set(activePostIds.map((id: any) => String(id)));
	const inactiveIds = candidateIds.filter((id: any) => !activeSet.has(String(id)));

	if (inactiveIds.length > 0) {
		await PropatyPostModel.updateMany(
			{ _id: { $in: inactiveIds } },
			{ $set: { status: STATUS.closed, is_active: false, closed_at: new Date() } }
		);
	}
};

const ownedPostFilter = async (req: Request): Promise<Record<string, unknown> | null> => {
	const id = req.params.id;
	if (!id || !mongoose.isValidObjectId(id)) return null;
	const me = await getDetailsByEmail(req.user?.email);
	if (!me?._id) return null;
	return { _id: id, created_by: me._id };
};

export const addPost = async (req: Request, res: Response): Promise<any> => {
	const {
		subject,
		about_post,
		property_type_object_id,
		lease_term,
		move_in_requirements,
		move_in_from,
		move_in_by,
		move_in_flexibility,
		location,
		preferred_suburbs,
		search_radius_km,
		rentalCityPreference,
		rentalStatePreference,
		latitude,
		longitude,
		start_price,
		end_price,
		start_size,
		end_size,
		garages,
		bathrooms,
		bedrooms,
		adults,
		children,
		about_you,
		employment_status,
		pets,
		smoking_preference,
		furnishing,
		home_needs,
		requires_disability_friendly_home,
		accessibility_needs,
		share_accessibility_consent,
		privacy_consent,
		balcony,
		amenities,
		status
	} = req.body;
	const userDetails = await findEmailToUserDetails(req.user.email, ROLES.tenant);
	try {
		const isDraft = String(status || "").toUpperCase() === "DRAFT";
		const validPropertyTypeId =
			property_type_object_id && mongoose.Types.ObjectId.isValid(property_type_object_id)
				? property_type_object_id
				: null;

		const isCreatePostInstanse = {
			subject,
			about_post,
			property_type_object_id: validPropertyTypeId,
			lease_term: lease_term || "12 months",
			move_in_requirements: move_in_requirements || move_in_from || null,
			move_in_from: move_in_from || move_in_requirements || null,
			move_in_by: move_in_by || null,
			move_in_flexibility: move_in_flexibility || "A little flexible",
			location: location || (Array.isArray(preferred_suburbs) && preferred_suburbs[0]) || null,
			preferred_suburbs: Array.isArray(preferred_suburbs) ? preferred_suburbs : location ? [location] : [],
			search_radius_km: search_radius_km !== undefined ? Number(search_radius_km) : 5,
			rentalCityPreference,
			rentalStatePreference,
			latitude: latitude ?? null,
			longitude: longitude ?? null,
			start_price,
			end_price,
			start_size,
			end_size,
			garages: garages !== undefined && garages !== "" ? Number(garages) : 0,
			bathrooms: bathrooms !== undefined && bathrooms !== "" ? Number(bathrooms) : 0,
			bedrooms: bedrooms !== undefined && bedrooms !== "" ? Number(bedrooms) : 0,
			balcony: balcony !== undefined && balcony !== "" ? Number(balcony) : 0,
			adults: adults !== undefined && adults !== "" ? Number(adults) : 1,
			children: children !== undefined && children !== "" ? Number(children) : 0,
			amenities: Array.isArray(amenities) ? amenities : [],
			about_you,
			employment_status,
			pets,
			smoking_preference,
			furnishing: furnishing || "Unfurnished",
			home_needs: home_needs || {},
			requires_disability_friendly_home: Boolean(requires_disability_friendly_home),
			accessibility_needs: accessibility_needs || {},
			share_accessibility_consent: Boolean(share_accessibility_consent),
			privacy_consent: Boolean(privacy_consent),
			status: isDraft ? "DRAFT" : STATUS.active,
			is_active: !isDraft,
			last_activity_at: new Date(),
			closed_at: null,
			created_by: userDetails?._id
		};

		const propertyPost = await PropatyPostModel.create(isCreatePostInstanse);

		return res.status(StatusCodes.OK).json({
			message: isDraft ? "Draft saved successfully" : MESSAGE.get.succ,
			result: propertyPost
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Failed to save rental brief!"),
			error
		});
	}
};

export const postList = async (req: Request, res: Response): Promise<any> => {
	// console.log("🔍 Incoming Request Query:", req.query);
	console.log("🔍 Incoming req.user.email:", req.user?.email);
	const userDetails = req.user?.email ? await getDetailsByEmail(req.user.email) : "";

	// Auto-close posts older than 1 week with no activity before fetching
	await autoCloseInactivePosts(
		userDetails && typeof userDetails === "object" && userDetails.role === ROLES.tenant
			? userDetails._id
			: undefined
	);

	let query: any = {};
	let userId = {};
	if (userDetails && userDetails.role === ROLES.tenant) {
		query = { created_by: userDetails?._id };
		userId = userDetails?._id;
	} else {
		query = { is_active: true, status: { $nin: ["DRAFT", STATUS.closed] } };
	}
	console.log("userId", userId);

	try {
		const KNOWN_POST_STATUSES = new Set(["ACTIVE", "INACTIVE", "PAUSED", "CLOSED", "DRAFT"]);
		const rawParam1 = req.params.page;
		const rawParam2 = req.params.limit;
		const rawParam3 = req.params.status;

		let page = rawParam1;
		let limit = rawParam2;
		let paramStatus = rawParam3;

		if (rawParam1 && KNOWN_POST_STATUSES.has(String(rawParam1).trim().toUpperCase())) {
			paramStatus = rawParam1;
			page = rawParam2;
			limit = rawParam3;
		}

		const sortBy = "created_date";
		const sortOrder = "desc";
		const {
			start_price,
			end_price,
			start_size,
			end_size,
			garages,
			bathrooms,
			bedrooms,
			balcony,
			amenities,
			search,
			location,
			rentalCityPreference,
			rentalStatePreference,
			property_type,
			type,
			suburb,
			postcode,
			accessibility,
			status: queryStatus
		} = req.query;

		const statusFilter = paramStatus || queryStatus;

		const andConditions: any[] = [];
		if (userDetails && userDetails.role === ROLES.tenant) {
			andConditions.push({ created_by: userDetails?._id });
			if (statusFilter) {
				const normalizedStatus = String(statusFilter).trim().toUpperCase();
				if (normalizedStatus === "PAUSED" || normalizedStatus === STATUS.inactive) {
					andConditions.push({
						is_active: false,
						status: { $nin: [STATUS.closed, "DRAFT"] }
					});
				} else if (normalizedStatus === STATUS.active) {
					andConditions.push({ status: STATUS.active, is_active: true });
				} else {
					andConditions.push({ status: normalizedStatus });
				}
			}
		} else {
			andConditions.push({ is_active: true, status: { $nin: ["DRAFT", STATUS.closed] } });
		}

		// PRICE RANGE OVERLAP
		if (start_price || end_price) {
			const minPrice = Number(start_price) || 0;
			const maxPrice = Number(end_price) || Number.MAX_SAFE_INTEGER;

			andConditions.push({
				$or: [
					{
						$and: [{ start_price: { $lte: maxPrice } }, { end_price: { $gte: minPrice } }]
					},
					{
						$and: [
							{ start_price: { $gte: minPrice, $lte: maxPrice } },
							{ $or: [{ end_price: null }, { end_price: { $exists: false } }] }
						]
					},
					{
						$and: [
							{ end_price: { $gte: minPrice, $lte: maxPrice } },
							{ $or: [{ start_price: null }, { start_price: { $exists: false } }] }
						]
					}
				]
			});
		}

		// SIZE RANGE OVERLAP
		if (start_size || end_size) {
			const minSize = Number(start_size) || 0;
			const maxSize = Number(end_size) || Number.MAX_SAFE_INTEGER;

			andConditions.push({
				$and: [{ start_size: { $lte: maxSize } }, { end_size: { $gte: minSize } }]
			});
		}

		// DIRECT MINIMUM FILTERS
		if (garages) andConditions.push({ garages: { $gte: Number(garages) } });
		if (bathrooms) andConditions.push({ bathrooms: { $gte: Number(bathrooms) } });
		if (bedrooms) andConditions.push({ bedrooms: { $gte: Number(bedrooms) } });
		if (balcony) andConditions.push({ balcony: { $gte: Number(balcony) } });

		let amenitiesArr: string[] = [];
		if (amenities) {
			if (Array.isArray(amenities)) {
				amenitiesArr = amenities.map((a) => String(a));
			} else {
				amenitiesArr = String(amenities)
					.split(",")
					.map((a) => a.trim());
			}
		}

		if (amenitiesArr.length > 0) {
			const regexAmenities = amenitiesArr.map((a) => new RegExp(a.trim(), "i"));
			andConditions.push({ amenities: { $in: regexAmenities } });
		}

		if (location) {
			const term = String(location).trim();
			andConditions.push({
				$or: [
					{ location: { $regex: term, $options: "i" } },
					{ rentalCityPreference: { $regex: term, $options: "i" } }
				]
			});
		}

		// rentalCityPreference is matched flexibly post-lookup against rentalCityPreference, location, state, and member city/zip

		if (rentalStatePreference) {
			const term = String(rentalStatePreference).trim();
			andConditions.push({
				rentalStatePreference: { $regex: term, $options: "i" }
			});
		}

		const matchQuery = andConditions.length > 0 ? { $and: andConditions } : {};

		const selectedPropertyType = (type || property_type) as string;

		// ============ FETCH FILTERED DATA DIRECTLY ============
		const properties = await PropatyPostModel.aggregate([
			{
				$match: matchQuery // your dynamic filter query
			},
			{
				$lookup: {
					from: "wishlist_posts", // collection name
					let: { propertyId: "$_id" }, // send property _id
					pipeline: [
						{
							$match: {
								$expr: {
									$and: [
										{ $eq: ["$post_object_id", "$$propertyId"] },
										{ $eq: ["$user_object_id", userId] }
									]
								}
							}
						}
					],
					as: "wishlistData"
				}
			},
			{
				$lookup: {
					from: "property_types",
					localField: "property_type_object_id",
					foreignField: "_id",
					as: "property_type_object_id"
				}
			},
			{
				$unwind: {
					path: "$property_type_object_id",
					preserveNullAndEmptyArrays: true
				}
			},
			...(selectedPropertyType && selectedPropertyType !== "all"
				? (() => {
						const typeRegex = new RegExp(`^${selectedPropertyType.trim()}$`, "i");
						const orStages: any[] = [
							{ "property_type_object_id.slug": { $regex: typeRegex } },
							{ "property_type_object_id.name": { $regex: typeRegex } }
						];
						if (mongoose.Types.ObjectId.isValid(selectedPropertyType.trim())) {
							orStages.push({
								"property_type_object_id._id": new mongoose.Types.ObjectId(selectedPropertyType.trim())
							});
						}
						return [{ $match: { $or: orStages } }];
					})()
				: []),

			// populate created_by
			{
				$lookup: {
					from: "members",
					localField: "created_by",
					foreignField: "_id",
					as: "created_by"
				}
			},
			{
				$unwind: {
					path: "$created_by",
					preserveNullAndEmptyArrays: true
				}
			},
			...(accessibility && String(accessibility).trim() && String(accessibility).trim().toLowerCase() !== "any"
				? (() => {
						const rawAcc = String(accessibility).trim();
						const readableAcc = rawAcc.replace(/_/g, " ");
						const accRegex = new RegExp(readableAcc.replace(/\s+/g, "[\\s_-]*"), "i");
						return [
							{
								$lookup: {
									from: "user_preferences",
									localField: "created_by._id",
									foreignField: "user_id",
									as: "userPrefDocs"
								}
							},
							{
								$match: {
									$or: [
										{ amenities: { $regex: accRegex } },
										{ about_post: { $regex: accRegex } },
										{ subject: { $regex: accRegex } },
										{ "userPrefDocs.accessibility.essential_features": { $regex: accRegex } },
										{ "userPrefDocs.accessibility.preferred_features": { $regex: accRegex } }
									]
								}
							},
							{ $project: { userPrefDocs: 0 } }
						];
					})()
				: []),
			...(search || suburb || postcode || rentalCityPreference
				? (() => {
						const searchConditions: any[] = [];
						if (search) {
							const term = String(search).trim();
							if (term) {
								const reg = new RegExp(term, "i");
								searchConditions.push({
									$or: [
										{ subject: { $regex: reg } },
										{ location: { $regex: reg } },
										{ preferred_suburbs: { $regex: reg } },
										{ rentalCityPreference: { $regex: reg } },
										{ rentalStatePreference: { $regex: reg } },
										{ about_post: { $regex: reg } },
										{ "created_by.user_name": { $regex: reg } },
										{ "created_by.member_id": { $regex: reg } },
										{ "created_by.city": { $regex: reg } },
										{ "created_by.zip": { $regex: reg } },
										{ "created_by.state": { $regex: reg } }
									]
								});
							}
						}
						if (suburb || rentalCityPreference) {
							const term = String(suburb || rentalCityPreference).trim();
							if (term) {
								const reg = new RegExp(term, "i");
								searchConditions.push({
									$or: [
										{ location: { $regex: reg } },
										{ preferred_suburbs: { $regex: reg } },
										{ rentalCityPreference: { $regex: reg } },
										{ rentalStatePreference: { $regex: reg } },
										{ "created_by.city": { $regex: reg } },
										{ "created_by.state": { $regex: reg } },
										{ "created_by.zip": { $regex: reg } }
									]
								});
							}
						}
						if (postcode) {
							const term = String(postcode).trim();
							if (term) {
								const reg = new RegExp(term, "i");
								searchConditions.push({
									$or: [{ location: { $regex: reg } }, { "created_by.zip": { $regex: reg } }]
								});
							}
						}
						return searchConditions.length > 0 ? [{ $match: { $and: searchConditions } }] : [];
					})()
				: []),
			{
				$addFields: {
					is_wishlisted: { $gt: [{ $size: "$wishlistData" }, 0] }
				}
			},
			{
				$project: {
					wishlistData: 0 // remove lookup array
				}
			},
			{
				$sort: { createdAt: -1 }
			}
		]);

		const paginatedData = await paginateAndSort(properties, page, limit, sortBy, sortOrder);

		let enrichedPosts = paginatedData.data || [];
		const isTenantUser = userDetails && typeof userDetails === "object" && userDetails.role === ROLES.tenant;

		if (!isTenantUser && enrichedPosts.length > 0) {
			let requestMap = new Map<string, any>();
			if (userDetails && typeof userDetails === "object" && userDetails._id) {
				const postIds = enrichedPosts.map((p: any) => p._id);
				const myRequests = await RequestPropertyPostModel.find({
					requested_by: userDetails._id,
					property_post_object_id: { $in: postIds },
					is_active: true
				})
					.sort({ _id: -1 })
					.lean();

				for (const reqDoc of myRequests) {
					const key = String(reqDoc.property_post_object_id);
					const existing = requestMap.get(key);
					if (!existing || reqDoc.status === PROPERTY_POST_STATUS.approved) {
						requestMap.set(key, reqDoc);
					}
				}
			}

			enrichedPosts = enrichedPosts.map((post: any) => {
				const myReq = requestMap.get(String(post._id));
				const invitationStatus = myReq?.status || "NONE";
				const isApproved = invitationStatus === PROPERTY_POST_STATUS.approved;
				return {
					...post,
					invitation_status: invitationStatus,
					request_post_id: myReq?._id || null,
					is_send_request: Boolean(
						myReq && (invitationStatus === PROPERTY_POST_STATUS.pending || isApproved)
					),
					created_by: isApproved ? post.created_by : redactTenantIdentity(post.created_by)
				};
			});
		}

		let counts: { active: number; paused: number; closed: number } | undefined;
		if (isTenantUser && userDetails?._id) {
			const [activeCount, pausedCount, closedCount] = await Promise.all([
				PropatyPostModel.countDocuments({
					created_by: userDetails._id,
					status: STATUS.active,
					is_active: true
				}),
				PropatyPostModel.countDocuments({
					created_by: userDetails._id,
					is_active: false,
					status: { $nin: [STATUS.closed, "DRAFT"] }
				}),
				PropatyPostModel.countDocuments({
					created_by: userDetails._id,
					status: STATUS.closed
				})
			]);
			counts = {
				active: activeCount,
				paused: pausedCount,
				closed: closedCount
			};
		}

		// ============ 5. RETURN RESPONSE ============
		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Property listings fetched successfully",
			result: enrichedPosts,
			pagination: paginatedData.pagination,
			...(counts ? { counts } : {})
		});
	} catch (error) {
		console.error(" Error in postListfilter:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: "Failed to fetch property listings",
			error: error instanceof Error ? error.message : "Unknown error"
		});
	}
};

export const postDetails = async (req: Request, res: Response): Promise<any> => {
	const { id } = req.params;

	const fetchPropertyPost = await PropatyPostModel.findById(id)
		.populate("property_type_object_id")
		.populate("created_by")
		.sort({ createdAt: -1 })
		.lean();
	let updatedPropertyPost;
	if (fetchPropertyPost) {
		// "request sent" is per landlord: only count requests made by the current user
		const me = req.user?.email ? await getDetailsByEmail(req.user.email) : null;
		const isTenantOwner =
			me?._id &&
			String((fetchPropertyPost.created_by as any)?._id || fetchPropertyPost.created_by) === String(me._id);
		const myRequests = me?._id
			? await findRequestPropertyPost(fetchPropertyPost?._id?.toString(), String(me._id))
			: [];
		const approvedReq = myRequests.find((r: any) => r.status === PROPERTY_POST_STATUS.approved);
		const pendingReq = myRequests.find((r: any) => r.status === PROPERTY_POST_STATUS.pending);
		const activeReq = approvedReq || pendingReq || myRequests[0];
		const invitationStatus = activeReq?.status || "NONE";
		const canViewIdentity = Boolean(isTenantOwner || approvedReq);

		updatedPropertyPost = {
			...fetchPropertyPost,
			invitation_status: invitationStatus,
			request_post_id: activeReq?._id || null,
			is_send_request: Boolean(approvedReq || pendingReq),
			created_by: canViewIdentity
				? fetchPropertyPost.created_by
				: redactTenantIdentity(fetchPropertyPost.created_by)
		};
	}

	if (updatedPropertyPost == null) {
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.empty,
			result: {}
		});
	} else {
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: updatedPropertyPost != null ? updatedPropertyPost : {}
		});
	}
};

export const postUpdate = async (req: Request, res: Response): Promise<any> => {
	const {
		subject,
		about_post,
		property_type_object_id,
		lease_term,
		move_in_requirements,
		move_in_from,
		move_in_by,
		move_in_flexibility,
		location,
		preferred_suburbs,
		search_radius_km,
		rentalCityPreference,
		rentalStatePreference,
		latitude,
		longitude,
		start_price,
		end_price,
		start_size,
		end_size,
		garages,
		bathrooms,
		bedrooms,
		adults,
		children,
		balcony,
		amenities,
		about_you,
		employment_status,
		pets,
		smoking_preference,
		furnishing,
		home_needs,
		requires_disability_friendly_home,
		accessibility_needs,
		share_accessibility_consent,
		privacy_consent,
		status
	} = req.body;

	const isDraft = String(status || "").toUpperCase() === "DRAFT";
	const validPropertyTypeId =
		property_type_object_id && mongoose.Types.ObjectId.isValid(property_type_object_id)
			? property_type_object_id
			: null;

	const isUpdatePostInstanse: Record<string, any> = {
		subject,
		about_post,
		property_type_object_id: validPropertyTypeId,
		lease_term: lease_term || "12 months",
		move_in_requirements: move_in_requirements || move_in_from || null,
		move_in_from: move_in_from || move_in_requirements || null,
		move_in_by: move_in_by || null,
		move_in_flexibility: move_in_flexibility || "A little flexible",
		location: location || (Array.isArray(preferred_suburbs) && preferred_suburbs[0]) || null,
		preferred_suburbs: Array.isArray(preferred_suburbs) ? preferred_suburbs : location ? [location] : [],
		search_radius_km: search_radius_km !== undefined ? Number(search_radius_km) : 5,
		rentalCityPreference,
		rentalStatePreference,
		latitude: latitude ?? null,
		longitude: longitude ?? null,
		start_price,
		end_price,
		start_size,
		end_size,
		garages: garages !== undefined && garages !== "" ? Number(garages) : 0,
		bathrooms: bathrooms !== undefined && bathrooms !== "" ? Number(bathrooms) : 0,
		bedrooms: bedrooms !== undefined && bedrooms !== "" ? Number(bedrooms) : 0,
		balcony: balcony !== undefined && balcony !== "" ? Number(balcony) : 0,
		adults: adults !== undefined && adults !== "" ? Number(adults) : 1,
		children: children !== undefined && children !== "" ? Number(children) : 0,
		amenities: Array.isArray(amenities) ? amenities : [],
		about_you,
		employment_status,
		pets,
		smoking_preference,
		furnishing: furnishing || "Unfurnished",
		home_needs: home_needs || {},
		requires_disability_friendly_home: Boolean(requires_disability_friendly_home),
		accessibility_needs: accessibility_needs || {},
		share_accessibility_consent: Boolean(share_accessibility_consent),
		privacy_consent: Boolean(privacy_consent),
		last_activity_at: new Date()
	};
	if (status !== undefined) {
		isUpdatePostInstanse.status = isDraft ? "DRAFT" : STATUS.active;
		isUpdatePostInstanse.is_active = !isDraft;
		if (!isDraft) {
			isUpdatePostInstanse.closed_at = null;
		}
	}
	const filter = await ownedPostFilter(req);
	if (!filter) {
		return res.status(StatusCodes.BAD_REQUEST).json({ message: MESSAGE.custom("Invalid post id!") });
	}
	const propertyPost = await PropatyPostModel.findOneAndUpdate(filter, isUpdatePostInstanse, {
		new: true
	}).lean();
	if (!propertyPost) {
		return res.status(StatusCodes.NOT_FOUND).json({ message: MESSAGE.custom("Post not found!") });
	}
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: propertyPost
	});
};

export const postDelete = async (req: Request, res: Response): Promise<any> => {
	const filter = await ownedPostFilter(req);
	if (!filter) {
		return res.status(StatusCodes.BAD_REQUEST).json({ message: MESSAGE.custom("Invalid post id!") });
	}
	const DeletedData = await PropatyPostModel.findOneAndDelete(filter);
	if (!DeletedData) {
		return res.status(StatusCodes.NOT_FOUND).json({ message: MESSAGE.custom("Post not found!") });
	}
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.delete.succ,
		result: DeletedData
	});
};

export const postIsActive = async (req: Request, res: Response): Promise<any> => {
	const filter = await ownedPostFilter(req);
	const propertyPost = filter ? await PropatyPostModel.findOne(filter) : null;
	if (!propertyPost) {
		return res.status(StatusCodes.NOT_FOUND).json({ message: MESSAGE.custom("Post not found!") });
	}
	if (propertyPost.status === STATUS.closed) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Closed posts cannot be reactivated")
		});
	}
	const is_active = propertyPost.is_active === true ? false : true;
	const updatedPropertyPost = await PropatyPostModel.findByIdAndUpdate(
		propertyPost._id,
		{
			is_active,
			status: is_active ? STATUS.active : STATUS.inactive,
			last_activity_at: new Date()
		},
		{ new: true, lean: true }
	);
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: updatedPropertyPost
	});
};

// ************************************************************************************
export const sendpostRequest = async (req: Request, res: Response): Promise<any> => {
	const { property_post_object_id, properties = [], details = "" } = req.body;
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	const fetchPropertyPost = await PropatyPostModel.findById(property_post_object_id).lean();

	if (!fetchPropertyPost || !userDetails?._id) {
		return res.status(StatusCodes.NOT_FOUND).json({
			message: MESSAGE.get.empty,
			result: {}
		});
	}

	const existing = await RequestPropertyPostModel.findOne({
		property_post_object_id: fetchPropertyPost._id,
		requested_by: userDetails._id,
		status: { $in: [PROPERTY_POST_STATUS.pending, PROPERTY_POST_STATUS.approved] },
		is_active: true
	}).lean();

	if (existing) {
		return res.status(StatusCodes.OK).json({
			message:
				existing.status === PROPERTY_POST_STATUS.approved
					? "You are already connected with this tenant"
					: "Invitation already sent to this tenant",
			already_sent: true,
			result: existing
		});
	}

	const safeProperties = Array.isArray(properties) ? properties : [];
	const isRequestProperty = await RequestPropertyPostModel.create({
		property_post_object_id: fetchPropertyPost._id,
		properties: safeProperties,
		requested_by: userDetails._id,
		details: typeof details === "string" ? details : "",
		status: PROPERTY_POST_STATUS.pending
	});

	await PropatyPostModel.findByIdAndUpdate(fetchPropertyPost._id, {
		$set: { last_activity_at: new Date() }
	});

	if (fetchPropertyPost.created_by) {
		const senderName =
			[userDetails?.first_name, userDetails?.last_name].filter(Boolean).join(" ").trim() ||
			userDetails?.user_name ||
			"A landlord";
		await notifyUsers({
			userIds: [fetchPropertyPost.created_by],
			title: "New Property Invitation",
			message: `${senderName} invited you to connect regarding "${fetchPropertyPost.subject || "your rental request"}".`,
			clickUrl: "/my-posts",
			data: {
				type: "POST_INVITATION",
				postId: String(fetchPropertyPost._id)
			}
		});
	}

	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: isRequestProperty || {}
	});
};

export const acceptRejectPostRequest = async (req: Request, res: Response): Promise<any> => {
	const { request_post_id, status } = req.body;
	const upperStatus = String(status || "").toUpperCase();
	const propertyPostStatus =
		upperStatus === PROPERTY_POST_STATUS.approved || upperStatus === "ACCEPTED"
			? PROPERTY_POST_STATUS.approved
			: upperStatus === PROPERTY_POST_STATUS.rejected || upperStatus === "DECLINED"
				? PROPERTY_POST_STATUS.rejected
				: PROPERTY_POST_STATUS.pending;

	const existingReq = await RequestPropertyPostModel.findById(request_post_id)
		.populate("property_post_object_id")
		.lean();

	if (!existingReq) {
		return res.status(StatusCodes.NOT_FOUND).json({
			message: MESSAGE.get.empty,
			result: {}
		});
	}

	const me = req.user?.email ? await getDetailsByEmail(req.user.email) : null;
	const postOwnerId = (existingReq.property_post_object_id as any)?.created_by;
	if (me?._id && postOwnerId && String(postOwnerId) !== String(me._id) && me.role === ROLES.tenant) {
		return res.status(StatusCodes.FORBIDDEN).json({
			message: "Unauthorized to update this invitation",
			result: {}
		});
	}

	const isRequestPropertyPost = await RequestPropertyPostModel.findByIdAndUpdate(
		request_post_id,
		{ status: propertyPostStatus },
		{ new: true }
	)
		.lean()
		.exec();

	if (isRequestPropertyPost?.property_post_object_id) {
		await PropatyPostModel.findByIdAndUpdate(isRequestPropertyPost.property_post_object_id, {
			$set: { last_activity_at: new Date() }
		});
	}

	if (existingReq?.requested_by && propertyPostStatus !== PROPERTY_POST_STATUS.pending) {
		const postSubject = (existingReq.property_post_object_id as any)?.subject || "a rental request";
		await notifyUsers({
			userIds: [existingReq.requested_by],
			title: `Invitation ${propertyPostStatus === PROPERTY_POST_STATUS.approved ? "Accepted" : "Declined"}`,
			message: `Your invitation for "${postSubject}" was ${propertyPostStatus === PROPERTY_POST_STATUS.approved ? "accepted" : "declined"} by the tenant.`,
			clickUrl: "/find-tenant",
			data: {
				type: "POST_INVITATION_RESPONSE",
				requestPostId: String(request_post_id),
				status: propertyPostStatus
			}
		});
	}

	return res.status(StatusCodes.OK).json({
		message: isRequestPropertyPost == null ? MESSAGE.get.empty : MESSAGE.get.succ,
		result: isRequestPropertyPost || {}
	});
};

export const tenantInvitations = async (req: Request, res: Response): Promise<any> => {
	const me = req.user?.email ? await getDetailsByEmail(req.user.email) : null;
	if (!me?._id) {
		return res.status(StatusCodes.UNAUTHORIZED).json({
			message: "Unauthorized",
			result: []
		});
	}

	const myPosts = await PropatyPostModel.find({ created_by: me._id }).select("_id").lean();
	const postIds = myPosts.map((p: any) => p._id);

	if (postIds.length === 0) {
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.empty,
			result: [],
			pendingCount: 0
		});
	}

	const invitations = await RequestPropertyPostModel.find({
		property_post_object_id: { $in: postIds },
		is_active: true
	})
		.populate(
			"requested_by",
			"first_name last_name email phone_number phone_extension role company_details avatar user_name"
		)
		.populate("properties.property_object_id")
		.populate(
			"property_post_object_id",
			"subject location start_price end_price rentalCityPreference rentalStatePreference"
		)
		.sort({ _id: -1 })
		.lean();

	const pendingCount = invitations.filter((inv: any) => inv.status === PROPERTY_POST_STATUS.pending).length;

	return res.status(StatusCodes.OK).json({
		message: invitations.length ? MESSAGE.get.succ : MESSAGE.get.empty,
		result: invitations,
		pendingCount
	});
};
export const recivedpostRequestList = async (req: Request, res: Response): Promise<any> => {
	const { page, limit, postid } = req.params;
	// console.log("sssssssssssssssss", page, limit, postid);
	const userDetails = await findEmailToUserDetails(req.user.email, ROLES.member);

	// console.log("userDetails", userDetails);

	// if (!postid || postid === '') {
	// 	return res.status(StatusCodes.OK).json({
	// 		message: MESSAGE.get.empty,
	// 		result: []
	// 	});
	// }
	const propertyPosts = await RequestPropertyPostModel.find({ property_post_object_id: postid })
		.populate({ path: "property_post_object_id", populate: { path: "created_by" } })
		.populate({ path: "properties.property_object_id", populate: { path: "created_by" } })
		.populate({ path: "requested_by" })
		.lean();

	// console.log("propertyPosts", propertyPosts);
	if (!propertyPosts) {
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.empty,
			result: []
		});
	}
	// console.log("propertyPosts", propertyPosts);

	// const propertiesList = propertyPosts.flatMap(item => item.properties);

	// Safeguard: return early if no results
	if (propertyPosts.length === 0) {
		// must still respond, otherwise the client request hangs forever
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.empty,
			result: { properties: [] }
		});
	}

	// Extract the common post ID (use first one — they should all match)
	const property_post_object_id = propertyPosts[0].property_post_object_id;

	// Flatten all property_object_id values and deduplicate
	const allPropertyIds = [
		...new Set(propertyPosts.flatMap((item) => item.properties.map((p: any) => p.property_object_id)))
	];

	const propaties = {
		property_post_object: property_post_object_id,
		properties: allPropertyIds
	};

	// const propertyPostsa = await RequestPropertyPostModel.aggregate([
	// 	{
	// 		$lookup: {
	// 			from: "property_posts",
	// 			localField: "property_post_object_id",
	// 			foreignField: "_id",
	// 			as: "property_post_object"
	// 		}
	// 	},
	// 	{ $unwind: "$property_post_object" },

	// 	// 2️⃣ Populate Post Owner (created_by)
	// 	{
	// 		$lookup: {
	// 			from: "members",
	// 			localField: "property_post_object.created_by",
	// 			foreignField: "_id",
	// 			as: "property_post_object.created_by_user"
	// 		}
	// 	},
	// 	{
	// 		$set: {
	// 			"property_post_object.created_by_user": {
	// 				$arrayElemAt: ["$property_post_object.created_by_user", 0]
	// 			}
	// 		}
	// 	},
	// 	// 3️⃣ Filter by post + owner
	// 	{
	// 		$match: {
	// 			"property_post_object._id": new mongoose.Types.ObjectId(postid),
	// 			"property_post_object.created_by": new mongoose.Types.ObjectId(userDetails?._id)
	// 		}
	// 	},

	// 	// 4️⃣ Lookup full property objects for properties[]
	// 	{
	// 		$lookup: {
	// 			from: "properties",
	// 			localField: "properties.property_object_id",
	// 			foreignField: "_id",
	// 			as: "populated_properties"
	// 		}
	// 	},

	// 	// 5️⃣ Attach property_object to each array item
	// 	{
	// 		$addFields: {
	// 			properties: {
	// 				$map: {
	// 					input: "$properties",
	// 					as: "prop",
	// 					in: {
	// 						$mergeObjects: [
	// 							"$$prop",
	// 							{
	// 								property_object: {
	// 									$arrayElemAt: [
	// 										{
	// 											$filter: {
	// 												input: "$populated_properties",
	// 												as: "p",
	// 												cond: {
	// 													$eq: ["$$p._id", "$$prop.property_object_id"]
	// 												}
	// 											}
	// 										},
	// 										0
	// 									]
	// 								}
	// 							}
	// 						]
	// 					}
	// 				}
	// 			}
	// 		}
	// 	},

	// 	// 6️⃣ Remove temp lookup field
	// 	{ $unset: "populated_properties" },

	// 	// 7️⃣ Sort
	// 	{ $sort: { createdAt: -1 } }

	// ]);
	// console.log("recived-request", propaties);

	const result = await advancedFilterPaginate(propaties as any, { page: parseInt(page), limit: parseInt(limit) });

	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: propaties,
		pagination: {
			totalItems: result.totalItems,
			totalPages: result.totalPages,
			currentPage: result.currentPage,
			limit
		}
	});
};

export const recivedpostRequestDetails = async (req: Request, res: Response): Promise<any> => {
	const { id } = req.params;
	// const fetchPropertyPost = await PropatyPostModel.find().populate('property_type_object_id').populate('created_by').sort({ createdAt: -1 }).lean();
	const fetchPropertyPost = await RequestPropertyPostModel.findById(id)
		.populate("property_type_object_id")
		.populate("created_by")
		.sort({ createdAt: -1 })
		.lean();

	// const result = await paginateQuery(fetchPropertyPost as any, { page: parseInt(page), limit: parseInt(limit) });

	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: fetchPropertyPost
	});
};

// ************************************************************************
export const savePostAdd = async (req: Request, res: Response): Promise<any> => {
	// const postId = req.body.post_object_id; // Support ID from params or body
	// console.log(postId);
	const { post_object_id, status } = req.body;
	if (!post_object_id) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error: "Post ID is required"
		});
	}
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	try {
		let wishlist;
		if (status) {
			wishlist = await WishlistPostModel.findOneAndUpdate(
				{ post_object_id: post_object_id, user_object_id: userDetails?._id },
				{ post_object_id: post_object_id, user_object_id: userDetails?._id },
				{ new: true, upsert: true }
			);
		} else {
			wishlist = await WishlistPostModel.findOneAndDelete({
				post_object_id: post_object_id,
				user_object_id: new mongoose.Types.ObjectId(userDetails?._id)
			});
		}
		return res.status(StatusCodes.OK).json({
			message: status ? MESSAGE.post.succ : MESSAGE.delete.succ,
			result: wishlist
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const savePostRemove = async (req: Request, res: Response): Promise<any> => {
	const postId = req.params.postId; // Support ID from params or body

	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	if (!userDetails) {
		// Handle the case where userDetails is null
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error: "User details not found"
		});
	}
	try {
		const wishlist = await WishlistPostModel.findOneAndDelete({
			post_object_id: postId,
			user_object_id: new mongoose.Types.ObjectId(userDetails?._id)
		});
		// await PropertyModel.findByIdAndUpdate(propertyId, { is_wishlist: false }, { new: true });
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.delete.succ,
			result: wishlist
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const savePostList = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = await getDetailsByEmail(req.user.email);

		const page = parseInt(req.params.page as string) || 1;
		const limit = parseInt(req.params.limit as string) || 10;
		const skip = (page - 1) * limit;

		const propertyTypeId = req.params.id;

		const pipeline: any[] = [
			{ $match: { user_object_id: userDetails?._id } },
			{
				$lookup: {
					from: "property_posts",
					localField: "post_object_id",
					foreignField: "_id",
					as: "post_data"
				}
			},
			{ $unwind: "$post_data" },

			...(propertyTypeId && propertyTypeId !== "null" && propertyTypeId !== "undefined"
				? [
						{
							$match: {
								"post_data.property_type_object_id": new mongoose.Types.ObjectId(propertyTypeId)
							}
						}
					]
				: []),

			{
				$lookup: {
					from: "property_types",
					localField: "post_data.property_type_object_id",
					foreignField: "_id",
					as: "post_data.property_type"
				}
			},
			{ $unwind: "$post_data.property_type" },

			// // Populate equivalent - created_by
			{
				$lookup: {
					from: "members",
					localField: "post_data.created_by",
					foreignField: "_id",
					as: "post_data.created_by"
				}
			},
			{ $unwind: "$post_data.created_by" },

			{ $sort: { createdAt: -1 } },
			{
				$facet: {
					data: [{ $skip: skip }, { $limit: limit }],
					totalCount: [{ $count: "count" }]
				}
			}
		];

		const [aggregationResult] = await WishlistPostModel.aggregate(pipeline);

		const data = aggregationResult?.data || [];
		const totalItems = aggregationResult?.totalCount?.[0]?.count || 0;
		const totalPages = Math.ceil(totalItems / limit);

		// Fetch invitation statuses for this landlord across saved posts
		const savedPostIds = data.map((item: any) => item.post_data?._id).filter(Boolean);
		const requestMap = new Map<string, any>();
		if (userDetails?._id && savedPostIds.length > 0) {
			const myRequests = await RequestPropertyPostModel.find({
				requested_by: userDetails._id,
				property_post_object_id: { $in: savedPostIds },
				is_active: true
			})
				.sort({ _id: -1 })
				.lean();

			for (const reqDoc of myRequests) {
				const key = String(reqDoc.property_post_object_id);
				const existing = requestMap.get(key);
				if (!existing || reqDoc.status === PROPERTY_POST_STATUS.approved) {
					requestMap.set(key, reqDoc);
				}
			}
		}

		const finalResult = await Promise.all(
			data.map(async (item: any) => {
				const typeId = item.post_data?.property_type_object_id?.toString();
				const postId = item.post_data?._id ? String(item.post_data._id) : "";
				const myReq = postId ? requestMap.get(postId) : null;
				const invitationStatus = myReq?.status || "NONE";
				const isApproved = invitationStatus === PROPERTY_POST_STATUS.approved;

				let totalAvailable = 0;
				if (typeId) {
					totalAvailable = await PropatyPostModel.countDocuments({
						property_type_object_id: typeId,
						is_active: true
					});
				}

				const postDetailsSafe = {
					...item.post_data,
					invitation_status: invitationStatus,
					is_send_request: Boolean(
						myReq && (invitationStatus === PROPERTY_POST_STATUS.pending || isApproved)
					),
					created_by: isApproved
						? item.post_data?.created_by
						: redactTenantIdentity(item.post_data?.created_by)
				};

				return {
					_id: item._id,
					post_details: postDetailsSafe,
					count: totalAvailable
				};
			})
		);

		return res.status(StatusCodes.OK).json({
			message: "Properties retrieved successfully",
			result: finalResult,
			pagination: { totalItems, totalPages, currentPage: page, limit }
		});
	} catch (error) {
		console.error("Error in listWishlistProperty:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			message: MESSAGE.error,
			error: error
		});
	}
};

export const listcategoryWishlistPost = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);

		// Parse pagination params with defaults
		const userId = userDetails?._id; // ObjectId

		const groupedWishlist = await WishlistPostModel.aggregate([
			// 1. Filter by the specific User
			{
				$match: {
					user_object_id: userDetails?._id
				}
			},
			// 2. Join with the Property Collection to get property details
			// Note: 'properties' must be the actual name of your collection in MongoDB
			{
				$lookup: {
					from: "property_posts",
					localField: "post_object_id",
					foreignField: "_id",
					as: "post"
				}
			},

			// 3. Unwind property array (lookup returns an array, we need an object)
			{
				$unwind: "$post"
			},
			// 4. Join with Property Type Collection to get the Type details (e.g., "saarthi")
			// Note: 'propertytypes' must be your actual collection name for Property Types
			{
				$lookup: {
					from: "property_types",
					localField: "property_type_object_id",
					foreignField: "_id",
					as: "propertyType"
				}
			},
			// 5. Unwind propertyType array
			{
				$unwind: "$propertyType"
			},
			// 6. Group by Property Type ID
			{
				$group: {
					_id: "$propertyType._id", // Group by the unique Type ID

					// Capture the property type details (Name, slug, img, etc.)
					propertyTypeDetails: { $first: "$propertyType" },

					// Count how many properties fall into this category
					totalCount: { $sum: 1 }
				}
			},
			// 7. (Optional) Clean up the output format
			{
				$project: {
					_id: 0, // Hide the ID if you only want the details object
					propertyType: "$propertyTypeDetails",
					count: "$totalCount"
				}
			}
		]);

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: groupedWishlist
		});
	} catch (error) {
		console.error("Error in listWishlistProperty:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			message: MESSAGE.error,
			error: error
		});
	}
};
