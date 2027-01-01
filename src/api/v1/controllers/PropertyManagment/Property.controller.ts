import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../constants/message";
import { uploadImageToS3Service } from "../../../../services/uploadImageS3/UploadImageS3";
import { scanAndSanitizeImage } from "../../../../services/security/imageScanner.service";
import PropertyModel from "../../../../model/models/propertyModel/Property.model";
import { findEmailToUserDetails, getDetailsByEmail } from "../../../../services/common/commonFunction.service";
import mongoose from "mongoose";
import RequestPropertyModel from "../../../../model/models/propertyModel/requestProperty.model";
import PropertMasterModel from "../../../../model/models/propertyModel/propertyMasterModel/PropertMasterModel.model";
import PropertyMasterModel from "../../../../model/models/propertyModel/propertyMasterModel/PropertMasterModel.model";
import slugify from "slugify";
import { generateShortId } from "../../../../services/common/slug.service";
import WishlistPropertyModel from "../../../../model/models/propertyModel/WishlistPropertyModel.model";
import { advancedFilterPaginate, paginateAndSort, paginateQuery } from "../../../../services/common/paginate.service";
import {
	findRequestProperty,
	findWishlistProperty,
	annotatePropertiesWithMatchScore,
	TenantPreferences,
	getTenantPreferences,
	applyMatchingScoreToProperties,
	calculatePropertyMatchScore
} from "../../../../utils/helper";
import { PROPERTY_STATUS } from "../../../../constants/status/status";
import { ROLES } from "../../../../constants/roles/roles";
import { notification, notifyUsers } from "../../../../services/notification/notification/notification.service";
import { get } from "axios";

const numericRangeCond = (fieldPath: string, min?: number, max?: number) => {
	const converted = {
		$convert: { input: `$${fieldPath}`, to: "double", onError: null, onNull: null }
	};
	const checks: any[] = [{ $ne: [converted, null] }];
	if (min !== undefined && !isNaN(min)) checks.push({ $gte: [converted, min] });
	if (max !== undefined && !isNaN(max) && max < Number.MAX_SAFE_INTEGER) checks.push({ $lte: [converted, max] });
	return { $expr: checks.length === 1 ? checks[0] : { $and: checks } };
};

const ALL_FEATURE_ARRAY_FIELDS = [
	"property_details.amenities_features",
	"property_details.accessibility.features",
	"property_details.outdoor.features",
	"property_details.outdoor.outdoor_entering_area",
	"property_details.outdoor.outdoor_entertaining",
	"property_details.interior.living_spaces",
	"property_details.interior.climate_and_comfort",
	"property_details.interior.kitchen_features",
	"property_details.interior.bedroom_features",
	"property_details.interior.bathroom_features",
	"property_details.interior.laundry",
	"property_details.interior.storage",
	"property_details.interior.security_and_access",
	"property_details.interior.finishes_and_extras",
	"property_details.interior.tech_and_connectivity"
];

const buildAmenityMatchConditions = (amenityList: string[], escapeRegex: (v: unknown) => string) => {
	return amenityList.map((raw) => {
		const normalized = raw.trim().toLowerCase().replace(/[-_]+/g, " ");
		const reg = new RegExp(escapeRegex(normalized).replace(/\s+/g, "[\\s\\-_]*"), "i");
		const orList: any[] = ALL_FEATURE_ARRAY_FIELDS.map((field) => ({ [field]: { $regex: reg } }));
		if (normalized.includes("pet")) {
			orList.push({ "property_details.additional_information.pets": "ALLOWED" });
		}
		if (normalized.includes("balcony")) {
			orList.push({ "property_details.outdoor.balcony": true });
		}
		if (normalized.includes("parking") || normalized.includes("garage")) {
			orList.push(numericRangeCond("property_details.features.parking", 1));
			orList.push(numericRangeCond("property_details.features.no_of_garage", 1));
		}
		return { $or: orList };
	});
};

export const exploerPropertyList = async (req: Request, res: Response): Promise<any> => {
	try {
		const page = parseInt((req.params.page as string) || "1", 10);
		const limit = parseInt((req.params.limit as string) || "10", 10);

		// 0. LOAD LOGGED-IN USER
		const userDetails = req.user?.email ? await getDetailsByEmail(req.user.email) : null;
		const preferenceResolution = await getTenantPreferences(userDetails?._id);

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
			search_location,
			state,
			suburb,
			sort_by_price,
			property_type,
			pets_allowed,
			outdoor_features,
			interior_features,
			accessibility,
			disability_friendly,
			lat,
			lng
		} = req.query;

		// =======================
		// 1. DYNAMIC QUERY BUILDER
		// =======================
		const query: any = {
			is_active: true,
			status: "APPROVED"
		};
		// User input is used as a literal in regexes (no ReDoS / regex injection) and
		// coerced to string so `?field[$ne]=x` can't inject Mongo operators.
		const escapeRegex = (value: unknown) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		// Several filters are OR-groups; collect them so one doesn't overwrite another's `$or`
		const andConditions: any[] = [];

		// ---------- Location Filters ----------
		if (state) {
			query["property_details.basic.state"] = { $regex: escapeRegex(state), $options: "i" };
		}

		if (suburb) {
			query["property_details.basic.suburb"] = { $regex: escapeRegex(suburb), $options: "i" };
		}

		// ---------- Property Type ----------
		if (property_type) {
			query["property_details.basic.property_type_id"] = String(property_type);
		}

		// ---------- Bedrooms Filter ----------
		if (bedrooms && !isNaN(Number(bedrooms)) && Number(bedrooms) > 0) {
			andConditions.push(numericRangeCond("property_details.features.no_of_bedrooms", Number(bedrooms)));
		}

		// ---------- Bathrooms Filter ----------
		if (bathrooms && !isNaN(Number(bathrooms)) && Number(bathrooms) > 0) {
			andConditions.push(numericRangeCond("property_details.features.no_of_bathrooms", Number(bathrooms)));
		}

		// ---------- Garages / Car spaces ----------
		if (garages && !isNaN(Number(garages)) && Number(garages) > 0) {
			const minGarages = Number(garages);
			andConditions.push({
				$or: [
					numericRangeCond("property_details.features.parking", minGarages),
					numericRangeCond("property_details.features.no_of_garage", minGarages)
				]
			});
		}

		// ---------- Balcony ----------
		if (balcony !== undefined && balcony !== "" && !isNaN(Number(balcony)) ? Number(balcony) > 0 : balcony === "true") {
			andConditions.push({
				$or: [
					{ "property_details.outdoor.balcony": true },
					{ "property_details.outdoor.features": { $regex: /balcony/i } },
					{ "property_details.amenities_features": { $regex: /balcony/i } }
				]
			});
		}

		// ---------- Pets Allowed ----------
		if (pets_allowed) {
			query["property_details.additional_information.pets"] = String(pets_allowed);
		}

		// --------- Size Filter ---------
		if ((start_size && Number(start_size) > 0) || (end_size && Number(end_size) > 0)) {
			const min = Number(start_size) || 0;
			const max = end_size && Number(end_size) > 0 ? Number(end_size) : Number.MAX_SAFE_INTEGER;

			andConditions.push({
				$or: [
					numericRangeCond("property_details.features.land_size", min, max),
					numericRangeCond("property_details.features.floor_area", min, max)
				]
			});
		}

		// ---------- Amenities / Feature Matching ----------
		if (amenities) {
			const amenityArray = (
				typeof amenities === "string"
					? amenities.split(",")
					: Array.isArray(amenities)
						? amenities
						: []
			)
				.map((a: any) => String(a).trim())
				.filter(Boolean);

			if (amenityArray.length > 0) {
				andConditions.push({
					$or: buildAmenityMatchConditions(amenityArray, escapeRegex)
				});
			}
		}

		// ---------- Outdoor Features (array match) ----------
		if (outdoor_features) {
			const outList = (
				typeof outdoor_features === "string"
					? outdoor_features.split(",")
					: Array.isArray(outdoor_features)
						? outdoor_features
						: []
			)
				.map((s: any) => String(s).trim())
				.filter(Boolean);

			for (const feat of outList) {
				const reg = new RegExp(escapeRegex(feat), "i");
				andConditions.push({
					$or: [
						{ "property_details.outdoor.features": { $regex: reg } },
						{ "property_details.outdoor.outdoor_entering_area": { $regex: reg } },
						{ "property_details.outdoor.outdoor_entertaining": { $regex: reg } },
						{ "property_details.amenities_features": { $regex: reg } }
					]
				});
			}
		}

		// ---------- Accessibility Features ----------
		if (disability_friendly === "true") {
			query["property_details.accessibility.is_disability_friendly"] = true;
		}
		if (accessibility) {
			const accList = (
				typeof accessibility === "string"
					? accessibility.split(",")
					: Array.isArray(accessibility)
						? accessibility
						: []
			)
				.map((s: any) => String(s).trim())
				.filter(Boolean);

			for (const feat of accList) {
				const reg = new RegExp(escapeRegex(feat), "i");
				andConditions.push({
					$or: [
						{ "property_details.accessibility.features": { $regex: reg } },
						{ "property_details.amenities_features": { $regex: reg } }
					]
				});
			}
		}

		// ---------- Interior Features (array match across all interior categories) ----------
		if (interior_features) {
			const intList = (
				typeof interior_features === "string"
					? interior_features.split(",")
					: Array.isArray(interior_features)
						? interior_features
						: []
			)
				.map((s: any) => String(s).trim())
				.filter(Boolean);

			const interiorFields = [
				"property_details.interior.living_spaces",
				"property_details.interior.climate_and_comfort",
				"property_details.interior.kitchen_features",
				"property_details.interior.bedroom_features",
				"property_details.interior.bathroom_features",
				"property_details.interior.laundry",
				"property_details.interior.storage",
				"property_details.interior.security_and_access",
				"property_details.interior.finishes_and_extras",
				"property_details.interior.tech_and_connectivity",
				"property_details.amenities_features"
			];

			for (const feat of intList) {
				const reg = new RegExp(escapeRegex(feat), "i");
				andConditions.push({
					$or: interiorFields.map((field) => ({ [field]: { $regex: reg } }))
				});
			}
		}

		// ---------- Search Fields ----------
		const buildSearchQuery = (term: string) => {
			const safe = escapeRegex(term);
			return {
				$or: [
					{ "property_details.basic.listing_headline": { $regex: safe, $options: "i" } },
					{ "property_details.basic.property_name": { $regex: safe, $options: "i" } },
					{ "property_details.basic.full_address": { $regex: safe, $options: "i" } },
					{ "property_details.basic.suburb": { $regex: safe, $options: "i" } },
					{ "property_details.basic.subrup": { $regex: safe, $options: "i" } },
					{ "property_details.basic.region_area": { $regex: safe, $options: "i" } },
					{ "property_details.basic.state": { $regex: safe, $options: "i" } },
					{ "property_details.basic.postcode": { $regex: safe, $options: "i" } },
					{ "property_details.basic.zip": { $regex: safe, $options: "i" } }
				]
			};
		};

		if (search) {
			andConditions.push(buildSearchQuery(search as string));
		}

		if (search_location) {
			andConditions.push(buildSearchQuery(search_location as string));
		}

		// ===============================
		// 1.5. REQUIRE LAT/LNG FIELDS WHEN FILTERING BY LOCATION
		// ===============================
		const userLat = lat ? Number(lat) : null;
		const userLng = lng ? Number(lng) : null;
		const isLocationSearch = userLat !== null && !isNaN(userLat) && userLng !== null && !isNaN(userLng);

		// ===============================
		// 2. PRICE FILTERING
		// ===============================
		if ((start_price && Number(start_price) > 0) || (end_price && Number(end_price) > 0)) {
			const min = Number(start_price) || 0;
			const max = end_price && Number(end_price) > 0 ? Number(end_price) : Number.MAX_SAFE_INTEGER;

			andConditions.push({
				$or: [
					numericRangeCond("property_details.rent_details.weekly_rent_price", min, max),
					numericRangeCond(
						"property_details.rent_details.monthly_rent_price",
						min * 4,
						max < Number.MAX_SAFE_INTEGER ? max * 4 : Number.MAX_SAFE_INTEGER
					)
				]
			});
		}

		if (andConditions.length) {
			query.$and = andConditions;
		}

		// ===============================
		// 3. SORTING (HTL, LTH, NEWEST, OLDEST)
		// ===============================
		let sortOption: any = { createdAt: -1 }; // default NEWEST

		if (sort_by_price) {
			const sort = String(sort_by_price).toUpperCase();
			if (sort === "HTL") {
				sortOption = { "property_details.rent_details.weekly_rent_price": -1 };
			} else if (sort === "LTH") {
				sortOption = { "property_details.rent_details.weekly_rent_price": 1 };
			} else if (sort === "NEWEST") {
				sortOption = { createdAt: -1 };
			} else if (sort === "OLDEST") {
				sortOption = { createdAt: 1 };
			}
		}

		// ===============================
		// 4. FETCH DATA
		// ===============================

		/**
		 * Haversine formula – returns distance in km between two lat/lng points.
		 */
		const haversineDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
			const R = 6371; // Earth radius in km
			const toRad = (deg: number) => (deg * Math.PI) / 180;
			const dLat = toRad(lat2 - lat1);
			const dLng = toRad(lng2 - lng1);
			const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
			return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
		};

		let properties: any[];
		let totalRecords: number;

		// Fetch ALL matching docs (no pagination yet) so we can sort by distance / match score
		const allProperties = await PropertyModel.find(query)
			.populate({
				path: "created_by",
				select: "email role first_name last_name phone company_details profile_image"
			})
			.populate({
				path: "property_details.basic.property_type_id",
				select: "name slug description"
			})
			.sort(sortOption)
			.lean();

		if (lat && lng) {
			// Attach distance (km) to each property and sort nearest → farthest
			const withDistance = allProperties.map((p: any) => {
				const propLat = parseFloat(p?.property_details?.basic?.latitude);
				const propLng = parseFloat(p?.property_details?.basic?.longitude);
				const distance =
					!isNaN(propLat) && !isNaN(propLng)
						? haversineDistance(userLat!, userLng!, propLat, propLng)
						: Infinity; // push properties without coords to the end
				return { ...p, distance_km: parseFloat(distance.toFixed(2)) };
			});
			withDistance.sort((a: any, b: any) => a.distance_km - b.distance_km);

			totalRecords = withDistance.length;
			properties = withDistance.slice((page - 1) * limit, page * limit);
		} else {
			totalRecords = allProperties.length;
			properties = allProperties.slice((page - 1) * limit, page * limit);
		}

		// ===============================
		// 4.1. ADD REQUEST & WISHLIST STATUS
		// ===============================
		let propertiesWithStatus = properties;
		if (userDetails) {
			propertiesWithStatus = await Promise.all(
				properties.map(async (item: any) => {
					const isWishList = await findWishlistProperty(item._id as string, userDetails as any);
					const isfindRequestProperty = await findRequestProperty(item._id as string, userDetails as any);
					return {
						...item,
						is_send_request: isfindRequestProperty.length > 0,
						send_request_status: isfindRequestProperty[0]?.status || null,
						is_wishlist: isWishList.length > 0
					};
				})
			);
		}

		// ===============================
		// 4.2. MATCHING SCORE (Algorithm v1)
		// ===============================
		const { propertiesWithScore, matchingMeta } = applyMatchingScoreToProperties(
			propertiesWithStatus,
			preferenceResolution
		);

		// ===============================
		// 5. RESPONSE
		// ===============================
		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Property listings fetched successfully",
			result: propertiesWithScore,
			matching: matchingMeta,
			pagination: {
				current_page: page,
				page_size: limit,
				total_records: totalRecords,
				total_pages: Math.ceil(totalRecords / limit),
				has_next_page: page < Math.ceil(totalRecords / limit),
				has_previous_page: page > 1
			}
		});
	} catch (error: any) {
		console.error(" Error in explorerPropertyList:", error);

		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: "Property fetch unsuccessful!"
		});
	}
};
export const listExploerProperty = async (req: Request, res: Response): Promise<any> => {
	try {
		const page = parseInt(req.query.page as string);
		const limit = parseInt(req.query.limit as string);

		// Get user details for request/wishlist status and matching preferences
		const userDetails = req.user?.email ? await getDetailsByEmail(req.user.email) : null;
		const preferenceResolution = await getTenantPreferences(userDetails?._id);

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
			search_location,
			state,
			suburb,
			sort_by_price,
			property_type,
			pets_allowed,
			outdoor_features,
			interior_features,
			accessibility,
			disability_friendly,
			lat,
			lng
		} = req.query;

		// =======================
		// 1. DYNAMIC QUERY BUILDER
		// =======================
		const query: any = {
			is_active: true,
			status: "APPROVED"
		};
		// User input is used as a literal in regexes (no ReDoS / regex injection) and
		// coerced to string so `?field[$ne]=x` can't inject Mongo operators.
		const escapeRegex = (value: unknown) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		// Several filters are OR-groups; collect them so one doesn't overwrite another's `$or`
		const andConditions: any[] = [];

		// ---------- Location Filters ----------
		if (state) {
			query["property_details.basic.state"] = { $regex: escapeRegex(state), $options: "i" };
		}

		if (suburb) {
			query["property_details.basic.suburb"] = { $regex: escapeRegex(suburb), $options: "i" };
		}

		// ---------- Property Type ----------
		if (property_type) {
			query["property_details.basic.property_type_id"] = String(property_type);
		}

		// ---------- Bedrooms Filter ----------
		if (bedrooms && !isNaN(Number(bedrooms)) && Number(bedrooms) > 0) {
			andConditions.push(numericRangeCond("property_details.features.no_of_bedrooms", Number(bedrooms)));
		}

		// ---------- Bathrooms Filter ----------
		if (bathrooms && !isNaN(Number(bathrooms)) && Number(bathrooms) > 0) {
			andConditions.push(numericRangeCond("property_details.features.no_of_bathrooms", Number(bathrooms)));
		}

		// ---------- Garages ----------
		if (garages && !isNaN(Number(garages)) && Number(garages) > 0) {
			const minGarages = Number(garages);
			andConditions.push({
				$or: [
					numericRangeCond("property_details.features.parking", minGarages),
					numericRangeCond("property_details.features.no_of_garage", minGarages)
				]
			});
		}

		// ---------- Balcony ----------
		if (balcony !== undefined && balcony !== "" && !isNaN(Number(balcony)) ? Number(balcony) > 0 : balcony === "true") {
			andConditions.push({
				$or: [
					{ "property_details.outdoor.balcony": true },
					{ "property_details.outdoor.features": { $regex: /balcony/i } },
					{ "property_details.amenities_features": { $regex: /balcony/i } }
				]
			});
		}

		// ---------- Pets Allowed ----------
		if (pets_allowed) {
			query["property_details.additional_information.pets"] = String(pets_allowed);
		}

		// --------- Size Filter ---------
		if ((start_size && Number(start_size) > 0) || (end_size && Number(end_size) > 0)) {
			const min = Number(start_size) || 0;
			const max = end_size && Number(end_size) > 0 ? Number(end_size) : Number.MAX_SAFE_INTEGER;

			andConditions.push({
				$or: [
					numericRangeCond("property_details.features.land_size", min, max),
					numericRangeCond("property_details.features.floor_area", min, max)
				]
			});
		}

		// ---------- Amenities (OR Matching) ----------
		if (amenities) {
			const amenityArray = (
				typeof amenities === "string"
					? amenities.split(",")
					: Array.isArray(amenities)
						? amenities
						: []
			)
				.map((a: any) => String(a).trim())
				.filter(Boolean);

			if (amenityArray.length > 0) {
				andConditions.push({
					$or: buildAmenityMatchConditions(amenityArray, escapeRegex)
				});
			}
		}

		// ---------- Outdoor Features ----------
		if (outdoor_features) {
			const outList = (
				typeof outdoor_features === "string"
					? outdoor_features.split(",")
					: Array.isArray(outdoor_features)
						? outdoor_features
						: []
			)
				.map((s: any) => String(s).trim())
				.filter(Boolean);

			for (const feat of outList) {
				const reg = new RegExp(escapeRegex(feat), "i");
				andConditions.push({
					$or: [
						{ "property_details.outdoor.features": { $regex: reg } },
						{ "property_details.outdoor.outdoor_entering_area": { $regex: reg } },
						{ "property_details.outdoor.outdoor_entertaining": { $regex: reg } },
						{ "property_details.amenities_features": { $regex: reg } }
					]
				});
			}
		}

		// ---------- Interior Features ----------
		if (interior_features) {
			const intList = (
				typeof interior_features === "string"
					? interior_features.split(",")
					: Array.isArray(interior_features)
						? interior_features
						: []
			)
				.map((s: any) => String(s).trim())
				.filter(Boolean);

			const interiorFields = [
				"property_details.interior.living_spaces",
				"property_details.interior.climate_and_comfort",
				"property_details.interior.kitchen_features",
				"property_details.interior.bedroom_features",
				"property_details.interior.bathroom_features",
				"property_details.interior.laundry",
				"property_details.interior.storage",
				"property_details.interior.security_and_access",
				"property_details.interior.finishes_and_extras",
				"property_details.interior.tech_and_connectivity",
				"property_details.amenities_features"
			];

			for (const feat of intList) {
				const reg = new RegExp(escapeRegex(feat), "i");
				andConditions.push({
					$or: interiorFields.map((field) => ({ [field]: { $regex: reg } }))
				});
			}
		}

		// ---------- Accessibility Features ----------
		if (disability_friendly === "true") {
			query["property_details.accessibility.is_disability_friendly"] = true;
		}
		if (accessibility) {
			const accList = (
				typeof accessibility === "string"
					? accessibility.split(",")
					: Array.isArray(accessibility)
						? accessibility
						: []
			)
				.map((s: any) => String(s).trim())
				.filter(Boolean);

			for (const feat of accList) {
				const reg = new RegExp(escapeRegex(feat), "i");
				andConditions.push({
					$or: [
						{ "property_details.accessibility.features": { $regex: reg } },
						{ "property_details.amenities_features": { $regex: reg } }
					]
				});
			}
		}

		// ---------- Search Fields ----------
		const buildSearchQuery = (term: string) => ({
			$or: [
				{ "property_details.basic.listing_headline": { $regex: escapeRegex(term), $options: "i" } },
				{ "property_details.basic.property_name": { $regex: escapeRegex(term), $options: "i" } },
				{ "property_details.basic.full_address": { $regex: escapeRegex(term), $options: "i" } },
				{ "property_details.basic.subrup": { $regex: escapeRegex(term), $options: "i" } },
				{ "property_details.basic.state": { $regex: escapeRegex(term), $options: "i" } },
				{ "property_details.basic.pincode": { $regex: escapeRegex(term), $options: "i" } }
			]
		});

		if (search) {
			andConditions.push(buildSearchQuery(search as string));
		}

		if (search_location) {
			andConditions.push(buildSearchQuery(search_location as string));
		}

		// ===============================
		// 1.5. REQUIRE LAT/LNG FIELDS WHEN FILTERING BY LOCATION
		// ===============================
		const userLat = lat ? Number(lat) : null;
		const userLng = lng ? Number(lng) : null;
		const isLocationSearch = userLat !== null && !isNaN(userLat) && userLng !== null && !isNaN(userLng);

		// ===============================
		// 2. PRICE FILTERING
		// ===============================
		if ((start_price && Number(start_price) > 0) || (end_price && Number(end_price) > 0)) {
			const min = Number(start_price) || 0;
			const max = end_price && Number(end_price) > 0 ? Number(end_price) : Number.MAX_SAFE_INTEGER;

			andConditions.push({
				$or: [
					numericRangeCond("property_details.rent_details.weekly_rent_price", min, max),
					numericRangeCond(
						"property_details.rent_details.monthly_rent_price",
						min * 4,
						max < Number.MAX_SAFE_INTEGER ? max * 4 : Number.MAX_SAFE_INTEGER
					)
				]
			});
		}

		if (andConditions.length) {
			query.$and = andConditions;
		}

		// ===============================
		// 3. SORTING (HTL, LTH, NEWEST, OLDEST)
		// ===============================
		let sortOption: any = { createdAt: -1 }; // default NEWEST

		if (sort_by_price) {
			const sort = String(sort_by_price).toUpperCase();
			if (sort === "HTL") {
				sortOption = { "property_details.rent_details.weekly_rent_price": -1 };
			} else if (sort === "LTH") {
				sortOption = { "property_details.rent_details.weekly_rent_price": 1 };
			} else if (sort === "NEWEST") {
				sortOption = { createdAt: -1 };
			} else if (sort === "OLDEST") {
				sortOption = { createdAt: 1 };
			}
		}

		// ===============================
		// 4. FETCH DATA
		// ===============================

		/**
		 * Haversine formula – returns distance in km between two lat/lng points.
		 */
		const haversineDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
			const R = 6371; // Earth radius in km
			const toRad = (deg: number) => (deg * Math.PI) / 180;
			const dLat = toRad(lat2 - lat1);
			const dLng = toRad(lng2 - lng1);
			const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
			return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
		};

		let properties: any[];
		let totalRecords: number;

		// if (isLocationSearch) {
		// Fetch ALL matching docs (no pagination yet) so we can sort by distance
		const allProperties = await PropertyModel.find(query)
			.populate({
				path: "created_by",
				select: "email role first_name last_name phone company_details profile_image"
			})
			.populate({
				path: "property_details.basic.property_type_id",
				select: "name description"
			})
			.sort(sortOption) // sort_by_price (LTH/HTL/NEWEST/OLDEST) was computed but never applied
			.lean();

		if (lat && lng) {
			// Attach distance (km) to each property and sort nearest → farthest
			const withDistance = allProperties.map((p: any) => {
				const propLat = parseFloat(p?.property_details?.basic?.latitude);
				const propLng = parseFloat(p?.property_details?.basic?.longitude);
				const distance =
					!isNaN(propLat) && !isNaN(propLng)
						? haversineDistance(userLat!, userLng!, propLat, propLng)
						: Infinity; // push properties without coords to the end
				return { ...p, distance_km: parseFloat(distance.toFixed(2)) };
			});
			withDistance.sort((a: any, b: any) => a.distance_km - b.distance_km);

			totalRecords = withDistance.length;
			properties = withDistance.slice((page - 1) * limit, page * limit);
		} else {
			totalRecords = allProperties.length;
			properties = allProperties.slice((page - 1) * limit, page * limit);
		}

		// } else {
		// 	totalRecords = await PropertyModel.countDocuments(query);
		// properties = await PropertyModel.find(query)
		// 	.populate({
		// 		path: "created_by",
		// 		select: "email role first_name last_name phone company_details profile_image"
		// 	})
		// 	.populate({
		// 		path: "property_details.basic.property_type_id",
		// 		select: "name description"
		// 	})
		// 	.sort(sortOption)
		// 	.skip((page - 1) * limit)
		// 	.limit(limit)
		// 	.lean();
		// }

		// ===============================
		// 4.1. ADD REQUEST & WISHLIST STATUS
		// ===============================
		let propertiesWithStatus = properties;
		if (userDetails) {
			propertiesWithStatus = await Promise.all(
				properties.map(async (item: any) => {
					const isWishList = await findWishlistProperty(item._id as string, userDetails as any);
					const isfindRequestProperty = await findRequestProperty(item._id as string, userDetails as any);
					return {
						...item,
						is_send_request: isfindRequestProperty.length > 0,
						send_request_status: isfindRequestProperty[0]?.status || null,
						is_wishlist: isWishList.length > 0
					};
				})
			);
		}
		// ===============================
		// 4.2. MATCHING SCORE (Algorithm v1)
		// ===============================
		const { propertiesWithScore, matchingMeta } = applyMatchingScoreToProperties(
			propertiesWithStatus,
			preferenceResolution
		);

		// ===============================
		// 5. RESPONSE
		// ===============================
		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Property listings fetched successfully",
			result: propertiesWithScore,
			matching: matchingMeta,
			pagination: {
				current_page: page,
				page_size: limit,
				total_records: totalRecords,
				total_pages: Math.ceil(totalRecords / limit),
				has_next_page: page < Math.ceil(totalRecords / limit),
				has_previous_page: page > 1
			}
		});
	} catch (error: any) {
		console.error(" Error in explorerPropertyList:", error);

		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: "Property fetch unsuccessful!"
		});
	}
};
// **********************************************************************************************************

// **********************************************************************************************************
// export const searchPropertyList = async (req: Request, res: Response): Promise<any> => {
// }

// ***********************************************************************************************************

const resolvePropertyOwner = (reqOwner: any, userFullDetails: any) => {
	const ownerFields = [
		reqOwner?.first_name,
		reqOwner?.middle_name,
		reqOwner?.last_name,
		reqOwner?.phone_number,
		reqOwner?.email,
		reqOwner?.full_address
	];
	const hasCustomOwner = ownerFields.some(
		(val) => (typeof val === "string" ? val.trim().length > 0 : Boolean(val))
	);

	if (hasCustomOwner) {
		return {
			first_name: typeof reqOwner?.first_name === "string" ? reqOwner.first_name.trim() || null : (reqOwner?.first_name ?? null),
			middle_name: typeof reqOwner?.middle_name === "string" ? reqOwner.middle_name.trim() || null : (reqOwner?.middle_name ?? null),
			last_name: typeof reqOwner?.last_name === "string" ? reqOwner.last_name.trim() || null : (reqOwner?.last_name ?? null),
			phone_number: typeof reqOwner?.phone_number === "string" ? reqOwner.phone_number.trim() || null : (reqOwner?.phone_number ?? null),
			email: typeof reqOwner?.email === "string" ? reqOwner.email.trim() || null : (reqOwner?.email ?? null),
			full_address: typeof reqOwner?.full_address === "string" ? reqOwner.full_address.trim() || null : (reqOwner?.full_address ?? null),
			...(reqOwner?._id ? { _id: reqOwner._id } : {})
		};
	}

	const userFullAddress = [
		userFullDetails?.address_line_1,
		userFullDetails?.address_line_2,
		userFullDetails?.city,
		userFullDetails?.state,
		userFullDetails?.zip,
		userFullDetails?.country
	]
		.filter((part): part is string => Boolean(part?.trim()))
		.join(", ");

	return {
		first_name: userFullDetails?.first_name ?? null,
		middle_name: userFullDetails?.middle_name ?? null,
		last_name: userFullDetails?.last_name ?? null,
		phone_number: userFullDetails?.phone_number ?? null,
		email: userFullDetails?.email ?? null,
		full_address: userFullAddress || null,
		...(userFullDetails?._id ? { _id: userFullDetails._id } : {})
	};
};

const TOTAL_PROPERTY_STEPS = 7;

const hasSectionSelection = (section: any): boolean => {
	if (!section || typeof section !== "object") return false;
	return Object.values(section).some((val) => {
		if (Array.isArray(val)) return val.length > 0;
		if (typeof val === "boolean") return val === true;
		if (typeof val === "number") return !Number.isNaN(val) && val > 0;
		if (typeof val === "string") return val.trim().length > 0;
		if (val && typeof val === "object") return hasSectionSelection(val);
		return false;
	});
};

const normalizeStepArray = (steps: unknown): number[] => {
	if (!Array.isArray(steps)) return [];
	const valid = new Set<number>();
	for (const s of steps) {
		const num = Number(s);
		if (Number.isInteger(num) && num >= 1 && num <= TOTAL_PROPERTY_STEPS) {
			valid.add(num);
		}
	}
	return Array.from(valid).sort((a, b) => a - b);
};

const resolvePropertyStepProgress = (
	docLike: {
		property_details?: any;
		owner_authority_confirmed?: boolean;
		is_complete?: boolean;
	},
	explicitCurrentStep?: unknown,
	explicitCompletedSteps?: unknown
): {
	current_step: number;
	completed_steps: number[];
	total_steps: number;
	completed_step_count: number;
} => {
	if (docLike?.is_complete) {
		const allSteps = [1, 2, 3, 4, 5, 6, 7];
		return {
			current_step: TOTAL_PROPERTY_STEPS,
			completed_steps: allSteps,
			total_steps: TOTAL_PROPERTY_STEPS,
			completed_step_count: allSteps.length
		};
	}

	const details = docLike?.property_details || {};
	const inferred: number[] = [];
	if (details.basic?.listing_headline || details.basic?.property_name || details.basic?.full_address) {
		inferred.push(1);
	}
	if (details.rent_details?.weekly_rent_price !== undefined && details.rent_details?.weekly_rent_price !== null) {
		inferred.push(2);
	}
	if (details.features?.no_of_bedrooms !== undefined && details.features?.no_of_bedrooms !== null) {
		inferred.push(3);
	}
	if (hasSectionSelection(details.interior)) {
		inferred.push(4);
	}
	if (hasSectionSelection(details.outdoor)) {
		inferred.push(5);
	}
	if (
		details.additional_information?.description ||
		details.additional_information?.pets ||
		docLike?.owner_authority_confirmed
	) {
		inferred.push(6);
	}
	if (Array.isArray(details.documents?.images) && details.documents.images.length > 0) {
		inferred.push(7);
	}

	const explicitSteps = normalizeStepArray(explicitCompletedSteps);
	const completed_steps =
		explicitCompletedSteps !== undefined
			? Array.from(new Set([...explicitSteps, ...inferred])).sort((a, b) => a - b)
			: inferred;

	const parsedCurrent = Number(explicitCurrentStep);
	let current_step: number;
	if (
		explicitCurrentStep !== undefined &&
		Number.isInteger(parsedCurrent) &&
		parsedCurrent >= 1 &&
		parsedCurrent <= TOTAL_PROPERTY_STEPS
	) {
		current_step = parsedCurrent;
	} else {
		const firstIncomplete = [1, 2, 3, 4, 5, 6, 7].find((s) => !completed_steps.includes(s));
		current_step = firstIncomplete ?? TOTAL_PROPERTY_STEPS;
	}

	return {
		current_step,
		completed_steps,
		total_steps: TOTAL_PROPERTY_STEPS,
		completed_step_count: completed_steps.length
	};
};

export const addProperty = async (req: Request, res: Response): Promise<any> => {
	const propertyId = req.body.property_object_id; // Support ID from params or body
	try {
		const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
		const userFullDetails = await getDetailsByEmail(req.user.email);
		const {
			property_details: {
				basic,
				rent_details,
				features,
				accessibility,
				interior,
				outdoor,
				additional_information,
				amenities_features,
				nearby_amenities,
				documents
			},
			property_owner,
			owner_authority_confirmed,
			is_complete,
			is_active,
			current_step,
			completed_steps
		} = req.body;
		const propertyOwner = resolvePropertyOwner(property_owner, userFullDetails);
		let savedProperty;
		if (propertyId) {
			const updateData: any = {};
			if (property_owner !== undefined) updateData.property_owner = propertyOwner;
			if (owner_authority_confirmed !== undefined) updateData.owner_authority_confirmed = Boolean(owner_authority_confirmed);
			if (basic !== undefined) updateData["property_details.basic"] = basic;
			if (rent_details !== undefined) updateData["property_details.rent_details"] = rent_details;
			if (features !== undefined) updateData["property_details.features"] = features;
			if (accessibility !== undefined) updateData["property_details.accessibility"] = accessibility;
			if (interior !== undefined) updateData["property_details.interior"] = interior;
			if (outdoor !== undefined) updateData["property_details.outdoor"] = outdoor;
			if (amenities_features !== undefined)
				updateData["property_details.amenities_features"] = amenities_features;
			if (nearby_amenities !== undefined) updateData["property_details.nearby_amenities"] = nearby_amenities;
			if (additional_information !== undefined)
				updateData["property_details.additional_information"] = additional_information;
			if (documents !== undefined) {
				if (documents.images !== undefined) updateData["property_details.documents.images"] = documents.images;
				if (documents.videos !== undefined) updateData["property_details.documents.videos"] = documents.videos;
				if (documents.floor_plans !== undefined) updateData["property_details.documents.floor_plans"] = documents.floor_plans;
			}
			if (is_complete !== undefined) updateData.is_complete = is_complete;
			if (is_active !== undefined) updateData.is_active = is_active;
			if (req.body.status !== undefined) {
				updateData.status = req.body.status;
				if (req.body.status === "SUBMITTED") {
					updateData.rejection_reason = null;
				}
			} else if (is_complete === true) {
				updateData.status = "SUBMITTED";
				updateData.rejection_reason = null;
			}

			const existingForSteps = await PropertyModel.findById(propertyId).lean();
			if (existingForSteps) {
				const mergedDoc = {
					property_details: {
						...(existingForSteps.property_details || {}),
						...(basic !== undefined ? { basic } : {}),
						...(rent_details !== undefined ? { rent_details } : {}),
						...(features !== undefined ? { features } : {}),
						...(accessibility !== undefined ? { accessibility } : {}),
						...(interior !== undefined ? { interior } : {}),
						...(outdoor !== undefined ? { outdoor } : {}),
						...(additional_information !== undefined ? { additional_information } : {}),
						...(documents !== undefined
							? {
									documents: {
										...(existingForSteps.property_details?.documents || {}),
										...documents
									}
								}
							: {})
					},
					owner_authority_confirmed:
						owner_authority_confirmed !== undefined
							? Boolean(owner_authority_confirmed)
							: existingForSteps.owner_authority_confirmed,
					is_complete: is_complete !== undefined ? Boolean(is_complete) : existingForSteps.is_complete
				};
				const stepProgress = resolvePropertyStepProgress(mergedDoc, current_step, completed_steps);
				updateData.current_step = stepProgress.current_step;
				updateData.completed_steps = stepProgress.completed_steps;
				updateData.total_steps = stepProgress.total_steps;
				updateData.completed_step_count = stepProgress.completed_step_count;
			}

			// If no update data provided, return error or early response
			if (Object.keys(updateData).length === 0) {
				return res.status(400).json({
					success: false,
					message: "No update data provided"
				});
			}

			savedProperty = await PropertyModel.findByIdAndUpdate(propertyId, updateData, {
				new: true,
				runValidators: true
			});

			if (!savedProperty) {
				return res.status(404).json({
					success: false,
					message: "Property not found"
				});
			}

			if (updateData.status === "SUBMITTED" || is_complete === true) {
				const propName = savedProperty?.property_details?.basic?.property_name || "A property";
				await notification({
					member_id: null,
					title: "New Property Submitted",
					message: `${propName} has been submitted for approval.`,
					clickUrl: "/property-approvals",
					data: {
						type: "NEW_PROPERTY_SUBMITTED",
						propertyId: String(savedProperty._id)
					}
				});
			}

			return res.status(200).json({
				success: true,
				message: "Property updated successfully",
				data: savedProperty
			});
		} else {
			// MongoDB automatically generates a unique property id with a digit length of 4 to 6 characters
			const propertyId = await generateShortId(6);
			// Create mode
			const stepProgress = resolvePropertyStepProgress(
				{
					property_details: {
						basic: basic || {},
						rent_details: rent_details || {},
						features: features || {},
						accessibility: accessibility || {},
						interior: interior || {},
						outdoor: outdoor || {},
						additional_information: additional_information || {},
						documents: documents || {}
					},
					owner_authority_confirmed: Boolean(owner_authority_confirmed),
					is_complete: is_complete || false
				},
				current_step,
				completed_steps
			);

			const propertyData = {
				property_id: propertyId,
				property_owner: propertyOwner,
				property_details: {
					basic: basic || {},
					rent_details: rent_details || {},
					features: features || {},
					accessibility: accessibility || {},
					interior: interior || {},
					outdoor: outdoor || {},
					additional_information: additional_information || {},
					amenities_features: amenities_features || [],
					nearby_amenities: nearby_amenities || []
				},
				owner_authority_confirmed: Boolean(owner_authority_confirmed),
				is_complete: is_complete || false,
				...stepProgress,
				is_active: is_active !== undefined ? is_active : true,
				created_by: userDetails?._id
			};
			const property = new PropertyModel(propertyData);
			savedProperty = await property.save();
			if (is_complete || savedProperty.status === "SUBMITTED") {
				const propName = savedProperty?.property_details?.basic?.property_name || "A new property";
				await notification({
					member_id: null,
					title: "New Property Submitted",
					message: `${propName} has been submitted for approval.`,
					clickUrl: "/property-approvals",
					data: {
						type: "NEW_PROPERTY_SUBMITTED",
						propertyId: String(savedProperty._id)
					}
				});
			}
			return res.status(201).json({
				success: true,
				message: "Property created successfully",
				data: savedProperty
			});
		}
	} catch (error) {
		console.error("Error in addProperty:", error);
		return res.status(500).json({
			success: false,
			message: "An error occurred while processing the property",
			error: error instanceof Error ? error.message : String(error)
		});
	}
};

export const scanPropertyImages = async (req: Request, res: Response): Promise<any> => {
	try {
		const files: Express.Multer.File[] = Array.isArray(req.files)
			? req.files
			: (req.files as any)?.images || [];

		if (!files.length) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "No images provided for scanning"
			});
		}

		const results: Array<{ name: string; safe: boolean; reason?: string }> = [];
		for (const file of files) {
			const scan = await scanAndSanitizeImage(file);
			if (scan.safe) {
				results.push({ name: file.originalname, safe: true });
			} else {
				results.push({ name: file.originalname, safe: false, reason: scan.reason });
			}
		}

		return res.status(StatusCodes.OK).json({
			success: true,
			results
		});
	} catch (error: any) {
		console.error("Error scanning property images:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: error?.message || "Failed to scan images"
		});
	}
};

export const propertyDocumentUpdate = async (req: Request, res: Response): Promise<any> => {
	try {
	const propertyId = req.body.property_object_id; // Support ID from params or body
	console.log("propertyId", propertyId);

	// console.log("req.files &&  in req.files", req.files)
	const uploadedImagesPromises =
		req.files && "images" in req.files
			? (req.files.images as Express.Multer.File[]).map(async (file) => {
					const fileName = file.originalname;
					const scan = await scanAndSanitizeImage(file);
					if (!scan.safe) {
						throw new Error(`Rejected "${fileName}": ${scan.reason}`);
					}

					const sanitizedFile = {
						...file,
						buffer: scan.sanitizedBuffer,
						size: scan.sanitizedBuffer.length
					};
					const imageUrl = await uploadImageToS3Service("property/images", sanitizedFile);

					if (imageUrl !== null) {
						return { url: imageUrl, name: fileName };
					}
				})
			: [];

	const uploadedVideosPromises =
		req.files && "videos" in req.files
			? (req.files.videos as Express.Multer.File[]).map(async (file) => {
					const fileName = file.originalname;
					const fileBuffer = file.buffer;
					const fileType = fileName.split(".").pop()?.toLowerCase();

					if (!fileType || !["mp4", "mov", "avi"].includes(fileType)) {
						throw new Error(
							`Invalid video file type. Only MP4, MOV, AVI are allowed. File name: ${fileName}`
						);
					}
					const videoUrl = await uploadImageToS3Service("property/videos", file);
					// console.log("videoUrl::l", videoUrl);

					if (videoUrl !== null) {
						return { url: videoUrl, name: fileName };
					}
				})
			: [];

	const uploadedFloorPlansPromises =
		req.files && "floor_plans" in req.files
			? (req.files.floor_plans as Express.Multer.File[]).map(async (file) => {
					const fileName = file.originalname;
					const fileBuffer = file.buffer;
					const fileType = fileName.split(".").pop()?.toLowerCase();

					if (!fileType || !["pdf", "jpg", "jpeg", "png"].includes(fileType)) {
						throw new Error(
							`Invalid floor plan file type. Only PDF, JPG, JPEG, PNG are allowed. File name: ${fileName}`
						);
					}
					const floorPlanUrl = await uploadImageToS3Service("property/floor_plans", file);
					// console.log("floorPlanUrl::l", floorPlanUrl);

					if (floorPlanUrl !== null) {
						return { url: floorPlanUrl, name: fileName };
					}
				})
			: [];

	const [uploadedImages, uploadedVideos, uploadedFloorPlans] = await Promise.all([
		uploadedImagesPromises.length ? Promise.all(uploadedImagesPromises) : Promise.resolve([]),
		uploadedVideosPromises.length ? Promise.all(uploadedVideosPromises) : Promise.resolve([]),
		uploadedFloorPlansPromises.length ? Promise.all(uploadedFloorPlansPromises) : Promise.resolve([])
	]);

	const savedProperty = await PropertyModel.findByIdAndUpdate(
		propertyId,
		{
			$push: {
				"property_details.documents.images": { $each: uploadedImages },
				"property_details.documents.videos": { $each: uploadedVideos },
				"property_details.documents.floor_plans": { $each: uploadedFloorPlans }
			}
		},
		{ new: true, runValidators: true }
	);
	if (!savedProperty) {
		return res.status(404).json({
			success: false,
			message: "Property not found"
		});
	}
	return res.status(200).json({
		success: true,
		message: "Property updated successfully",
		data: savedProperty
	});
	} catch (error: any) {
		console.error("Error updating property documents:", error);
		return res.status(StatusCodes.BAD_REQUEST).json({
			success: false,
			message: error?.message || "Failed to upload property documents"
		});
	}
};

export const listProperty = async (req: Request, res: Response): Promise<any> => {
	const { page, limit } = req.params;
	const userDetails = await getDetailsByEmail(req.user.email);

	const payload = {
		page: page,
		limit: limit
		// search: {
		// 	value: req.query.search || "",
		// 	fields: ["title", "city", "state"],
		// },

		// filters: {
		// 	AND: [
		// 		{ field: "is_active", operator: "eq", value: true },
		// 		{
		// 			field: "price",
		// 			operator: "between",
		// 			value: [
		// 				Number(req.query.minPrice || 0),
		// 				Number(req.query.maxPrice || 999999999),
		// 			],
		// 		},
		// 	],
		// },

		// sort: [
		// 	{ field: "createdAt", order: "desc" },
		// ],
	};
	try {
		// an undefined id is dropped from the filter and would match every user's documents
		if (!userDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({ message: MESSAGE.custom("User not found!") });
		}
		const baseQuery = await PropertyModel.find({ created_by: userDetails?._id })
			.populate({ path: "created_by" })
			.populate({ path: "property_details.basic.property_type_id" })
			.sort({ createdAt: -1 })
			.lean();

		// Create new array with wishlist status
		const propertiesWithWishlist = await Promise.all(
			baseQuery.map(async (item: any) => {
				const isWishList = await findWishlistProperty(item._id as string, userDetails as any);
				const isfindRequestProperty = await findRequestProperty(item._id as string, userDetails as any);
				return {
					...item,
					is_send_request: isfindRequestProperty.length > 0,
					send_request_status: isfindRequestProperty[0]?.status,
					is_wishlist: isWishList.length > 0
				};
			})
		);

		const result = await advancedFilterPaginate(propertiesWithWishlist, payload);
		return res.status(StatusCodes.OK).json({
			message: "Properties fetched successfully",
			result: result.data,
			pagination: {
				totalItems: result.totalItems,
				totalPages: result.totalPages,
				currentPage: result.currentPage,
				limit
			}
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			result: error
		});
	}
};

// Controller with proper typing
export const detailsProperty = async (req: Request, res: Response): Promise<any> => {
	const propertyId = req.params.id;
	console.log("propertyId", propertyId);

	try {
		// Check authentication
		if (!req.user) {
			return res.status(401).json({
				success: false,
				message: "Authentication required"
			});
		}

		// Get user details
		const userDetails = await getDetailsByEmail(req.user.email);

		if (!userDetails) {
			return res.status(404).json({
				success: false,
				message: "User not found"
			});
		}

		// Validate property ID
		if (!mongoose.Types.ObjectId.isValid(propertyId)) {
			return res.status(400).json({
				success: false,
				message: "Invalid property ID format"
			});
		}

		// Fetch property with all related data
		const property = await PropertyModel.findById(propertyId)
			.populate({
				path: "property_details.basic.property_type_id"
			})
			.populate({
				path: "created_by"
			})
			.lean();

		if (!property) {
			return res.status(404).json({
				success: false,
				message: "Property not found"
			});
		}

		// Check if user has sent request for this property
		const userRequest = await findRequestProperty(propertyId, userDetails._id);
		const userWishlist = await findWishlistProperty(propertyId, userDetails._id);
		console.log("userWishlist", userWishlist);

		// Calculate matching score if user preferences exist
		const preferenceResolution = await getTenantPreferences(userDetails._id);
		let matchScore: number | null = null;
		let matchBreakdown: any = null;
		let matchReasons: any = null;

		if (preferenceResolution.matchingState === "scored" && preferenceResolution.tenantPrefs) {
			const scored = calculatePropertyMatchScore(property as any, preferenceResolution.tenantPrefs);
			matchScore = scored.score;
			matchBreakdown = scored.breakdown;
			matchReasons = scored.reasons;
		}

		// Add request status and matching score to property object
		const propertyWithRequestStatus = {
			...property,
			is_send_request: userRequest && userRequest.length > 0,
			is_wishlist: userWishlist && userWishlist.length > 0,
			send_request_status: userRequest && userRequest.length > 0 ? userRequest[0].status : null,
			matchScore,
			matchPercentage: matchScore,
			matching_percentage: matchScore,
			matchBreakdown,
			matchReasons
		};

		res.status(200).json(propertyWithRequestStatus);
		// return res.status(200).json({
		// 	success: true,
		// 	message: "Property details retrieved successfully",
		// 	data: propertyWithRequestStatus
		// });
	} catch (error) {
		console.error("Error fetching property details:", error);
		return res.status(500).json({
			success: false,
			message: "Failed to retrieve property details",
			error: error instanceof Error ? error.message : "Unknown error"
		});
	}
};

// Filter for a property the current user may modify: admins can touch any property,
// everyone else only the ones they created. Returns null for a missing/invalid id —
// Mongoose drops `_id: undefined` from filters, which would match an arbitrary document.
const ownedPropertyFilter = async (req: Request): Promise<Record<string, unknown> | null> => {
	const id = req.params.id;
	if (!id || !mongoose.isValidObjectId(id)) return null;
	if (req.user?.role === ROLES.super_admin || req.user?.role === ROLES.admin) return { _id: id };
	const userDetails = await getDetailsByEmail(req.user?.email);
	if (!userDetails?._id) return null;
	return { _id: id, created_by: userDetails._id };
};

export const updateProperty = async (req: Request, res: Response): Promise<any> => {
	// Logic for updating a Property
	const filter = await ownedPropertyFilter(req);
	if (!filter) {
		return res.status(StatusCodes.BAD_REQUEST).json({ message: MESSAGE.custom("Invalid property id!") });
	}
	// ownership/identity fields are never client-editable
	const { _id, created_by, property_id, ...updates } = req.body ?? {};
	const updatedProperty = await PropertyModel.findOneAndUpdate(filter, updates, { new: true });
	if (!updatedProperty) {
		return res.status(StatusCodes.NOT_FOUND).json({ message: MESSAGE.custom("Property not found!") });
	}
	res.status(200).json(updatedProperty);
};

export const deleteProperty = async (req: Request, res: Response): Promise<any> => {
	// Logic for deleting a Property
	const filter = await ownedPropertyFilter(req);
	if (!filter) {
		return res.status(StatusCodes.BAD_REQUEST).json({ message: MESSAGE.custom("Invalid property id!") });
	}
	const DeletedData = await PropertyModel.findOneAndDelete(filter);
	if (!DeletedData) {
		return res.status(StatusCodes.NOT_FOUND).json({ message: MESSAGE.custom("Property not found!") });
	}
	res.status(200).json({
		message: MESSAGE.custom("Property deleted successfully!"),
		data: DeletedData
	});
};

export const setRentalAvailability = async (req: Request, res: Response): Promise<any> => {
	const userDetails = await getDetailsByEmail(req.user.email);

	const filter = await ownedPropertyFilter(req);
	const fetchProperty = filter ? await PropertyModel.findOne(filter) : null;
	if (!fetchProperty) {
		return res.status(404).json({
			success: false,
			message: "Property not found"
		});
	}

	console.log("fetchProperty", fetchProperty?.property_details?.basic?.is_available_for_rent);

	const is_available_for_rent = fetchProperty?.property_details?.basic?.is_available_for_rent === true ? false : true;
	const updatedProperty = await PropertyModel.findByIdAndUpdate(req.params.id, {
		$set: {
			"property_details.basic.is_available_for_rent": is_available_for_rent
		}
	});
	if (userDetails?._id) {
		const propName = fetchProperty?.property_details?.basic?.property_name || "Your property";
		await notifyUsers({
			userIds: [userDetails._id],
			title: "Property Availability Updated",
			message: `${propName} is now ${is_available_for_rent ? "available for rent" : "unavailable for rent"}.`,
			clickUrl: "/my-properties",
			data: {
				type: "PROPERTY_AVAILABILITY",
				propertyId: String(fetchProperty._id)
			}
		});
	}
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: updatedProperty
	});
};
// ********************************************************************************************
export const acceptRejectpropertyRequest = async (req: Request, res: Response): Promise<any> => {
	const { request_property_id, status, discription } = req.body;
	const propertyStatus =
		status.toUpperCase() === PROPERTY_STATUS.approved
			? PROPERTY_STATUS.approved
			: status.toUpperCase() === PROPERTY_STATUS.rejected
				? PROPERTY_STATUS.rejected
				: PROPERTY_STATUS.pending;

	const isRequestProperty = await RequestPropertyModel.findByIdAndUpdate(
		request_property_id,
		{ status: propertyStatus, discription: discription },
		{ new: true }
	)
		.lean()
		.exec();

	if (isRequestProperty?.requested_by && propertyStatus !== PROPERTY_STATUS.pending) {
		await notifyUsers({
			userIds: [isRequestProperty.requested_by],
			title: `Property Request ${propertyStatus === PROPERTY_STATUS.approved ? "Approved" : "Rejected"}`,
			message: `Your property request has been ${propertyStatus === PROPERTY_STATUS.approved ? "approved" : `rejected${discription ? `: ${discription}` : ""}`}.`,
			clickUrl: "/explore-properties",
			data: {
				type: "PROPERTY_REQUEST_STATUS",
				requestPropertyId: String(isRequestProperty._id),
				status: propertyStatus
			}
		});
	}

	return res.status(StatusCodes.OK).json({
		message: isRequestProperty == null ? MESSAGE.get.empty : MESSAGE.get.succ,
		result: isRequestProperty || {}
	});
};
// *********************************property Send Request for tenent***************************
export const propertySendRequest = async (req: Request, res: Response): Promise<any> => {
	const propertyId = req.body.property_object_id; // Support ID from params or body
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	const { page, limit } = req.params;

	try {
		const fetchProperty = await PropertyModel.findById(propertyId);
		if (!fetchProperty) {
			return res.status(404).json({
				success: false,
				message: "Property not found"
			});
		}
		// an undefined id is dropped from the filter and would match every user's documents
		if (!userDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({ message: MESSAGE.custom("User not found!") });
		}
		const existingPropertyRequest = await RequestPropertyModel.findOne({
			property_object_id: propertyId,
			requested_by: userDetails?._id
		});
		const propertyRequest = existingPropertyRequest
			? existingPropertyRequest
			: await RequestPropertyModel.create({ property_object_id: propertyId, requested_by: userDetails?._id });

		if (!existingPropertyRequest && fetchProperty?.created_by) {
			const propName = (fetchProperty as any)?.property_details?.basic?.property_name || "your property";
			const requesterName =
				[userDetails?.first_name, userDetails?.last_name].filter(Boolean).join(" ").trim() ||
				userDetails?.user_name ||
				"A tenant";
			await notifyUsers({
				userIds: [fetchProperty.created_by],
				title: "New Property Enquiry",
				message: `${requesterName} sent a rental request for ${propName}.`,
				clickUrl: "/my-properties",
				data: {
					type: "PROPERTY_REQUEST",
					propertyId: String(fetchProperty._id)
				}
			});
		}

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: propertyRequest
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const propertyRequestList = async (req: Request, res: Response): Promise<any> => {
	const { page, limit } = req.params;
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);

	try {
		// an undefined id is dropped from the filter and would match every user's documents
		if (!userDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({ message: MESSAGE.custom("User not found!") });
		}
		const propertyRequest = RequestPropertyModel.find({ requested_by: userDetails?._id })
			.populate({ path: "property_object_id" })
			.populate({ path: "requested_by" })
			.sort({ createdAt: -1 })
			.lean();

		const result = await paginateQuery(propertyRequest as any, { page: parseInt(page), limit: parseInt(limit) });

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: result.data,
			pagination: {
				totalItems: result.totalItems,
				totalPages: result.totalPages,
				currentPage: result.currentPage,
				limit
			}
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Property type fetch unsuccessful!"),
			error
		});
	}
};

export const propertyRequestDetails = async (req: Request, res: Response): Promise<any> => {
	const propertyRequestId = req.params.id; // Support ID from params or body
	try {
		const propertyRequest = await RequestPropertyModel.findById(propertyRequestId)
			.populate({ path: "property_object_id" })
			.populate({ path: "requested_by" })
			.lean();

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: propertyRequest
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const propertyRequestDelete = async (req: Request, res: Response): Promise<any> => {
	const propertyRequestId = req.params.id; // Support ID from params or body
	try {
		const propertyRequest = await RequestPropertyModel.findByIdAndDelete(propertyRequestId);
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.delete.succ,
			result: propertyRequest
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Property type fetch unsuccessful!"),
			error
		});
	}
};

// *******************************************************************************************
export const propertyRecivedRequest = async (req: Request, res: Response): Promise<any> => {
	const { page, limit } = req.params;
	const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);

	const fetchAllRequest = await RequestPropertyModel.aggregate([
		{
			$lookup: {
				from: "properties",
				localField: "property_object_id",
				foreignField: "_id",
				as: "property_object"
			}
		},
		{
			$unwind: "$property_object"
		},
		{
			$match: {
				"property_object.created_by": userDetails?._id // Now this works!
			}
		},
		{
			$sort: { createdAt: -1 }
		},
		{
			$project: {
				requested_by: 1,
				createdAt: 1,
				property_object_id: { $ifNull: ["$property_object", "$property_object_id"] }
			}
		}
	]);

	const result = await advancedFilterPaginate(fetchAllRequest as any, {
		page: parseInt(page),
		limit: parseInt(limit)
	});
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: result.data,
		pagination: {
			totalItems: result.totalItems,
			totalPages: result.totalPages,
			currentPage: result.currentPage,
			limit
		}
	});
};

export const propertyWiseRecivedRequest = async (req: Request, res: Response): Promise<any> => {
	const { pid, page, limit } = req.params;
	// const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	console.log(pid);
	let property_object_id = pid;
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	if (!userDetails || !userDetails._id) {
		return res.status(StatusCodes.UNAUTHORIZED).json({
			message: "Unauthorized: user not found"
		});
	}

	// 2) Validate ObjectIds
	if (!mongoose.Types.ObjectId.isValid(property_object_id)) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: "Invalid property_object_id"
		});
	}
	const propertyId = new mongoose.Types.ObjectId(property_object_id);

	const userId = typeof userDetails._id === "string" ? new mongoose.Types.ObjectId(userDetails._id) : userDetails._id;

	const fetchAllRequest = await RequestPropertyModel.aggregate([
		// 1) Join properties
		{
			$lookup: {
				from: "properties",
				localField: "property_object_id",
				foreignField: "_id",
				as: "property_object"
			}
		},
		// 2) Unwind properties (drop if not found)
		{ $unwind: { path: "$property_object", preserveNullAndEmptyArrays: false } },
		// 3) Filter by property id + created_by
		{
			$match: {
				"property_object._id": new mongoose.Types.ObjectId(property_object_id),
				"property_object.created_by": userId
			}
		},
		// 4) Lookup members (trim payload)
		{
			$lookup: {
				from: "members",
				let: { requesterId: "$requested_by" },
				pipeline: [{ $match: { $expr: { $eq: ["$_id", "$$requesterId"] } } }],
				as: "requested_by"
			}
		},
		// 5) Unwind requester (keep if not found)
		{ $unwind: { path: "$requested_by", preserveNullAndEmptyArrays: true } },
		// 6) Sort BEFORE project (so createdAt exists)
		{ $sort: { createdAt: -1, _id: -1 } },
		// 7) Project output (include createdAt because you return it)
		{
			$project: {
				_id: 1,
				status: 1,
				notes: 1,
				createdAt: 1,
				property: "$property_object",
				requester: "$requested_by"
			}
		}
	]);

	console.log("fetchAllRequest", fetchAllRequest);
	const result = await advancedFilterPaginate(fetchAllRequest as any, {
		page: parseInt(page),
		limit: parseInt(limit)
	});

	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		// result: fetchAllRequest,
		result: result.data,
		pagination: {
			totalItems: result.totalItems,
			totalPages: result.totalPages,
			currentPage: result.currentPage,
			limit
		}
	});
};

export const propertyRecivedRequestDetails = async (req: Request, res: Response): Promise<any> => {
	const propertyRequestId = req.params.id; // Support ID from params or body
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	try {
		const propertyRequest = await RequestPropertyModel.findById(propertyRequestId, {
			"property_object_id.created_by": userDetails?._id
		})
			.populate({ path: "property_object_id" })
			.populate({ path: "requested_by" })
			.lean();

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: propertyRequest
		});
	} catch (error) {
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			message: MESSAGE.get.fail,
			error
		});
	}
};

// ********************************************************************************************
export const addWishlistProperty = async (req: Request, res: Response): Promise<any> => {
	const propertyId = req.body.property_object_id; // Support ID from params or body

	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	try {
		const wishlist = await WishlistPropertyModel.findOneAndUpdate(
			{ property_object_id: propertyId, user_object_id: userDetails?._id },
			{ property_object_id: propertyId, user_object_id: userDetails?._id },
			{ new: true, upsert: true }
		);
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: wishlist
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error
		});
	}
};

export const removeWishlistProperty = async (req: Request, res: Response): Promise<any> => {
	const propertyId = req.params.id; // Support ID from params or body

	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	if (!userDetails) {
		// Handle the case where userDetails is null
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error: "User details not found"
		});
	}
	try {
		const wishlist = await WishlistPropertyModel.findOneAndDelete({
			property_object_id: propertyId,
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

export const listWishlistProperty = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = await getDetailsByEmail(req.user.email);
		const preferenceResolution = await getTenantPreferences(userDetails?._id);

		const page = parseInt(req.params.page as string) || 1;
		const limit = parseInt(req.params.limit as string) || 10;
		const skip = (page - 1) * limit;

		const propertyTypeId = req.params.id;

		const pipeline: any[] = [
			{ $match: { user_object_id: userDetails?._id } },
			{
				$lookup: {
					from: "properties",
					localField: "property_object_id",
					foreignField: "_id",
					as: "property_data"
				}
			},
			{ $unwind: "$property_data" },

			// Populate property_type to ensure property type name & slug are available for score calculation
			{
				$lookup: {
					from: "property_types",
					localField: "property_data.property_details.basic.property_type_id",
					foreignField: "_id",
					as: "property_type_doc"
				}
			},
			{
				$addFields: {
					"property_data.property_details.basic.property_type_id": {
						$ifNull: [
							{ $arrayElemAt: ["$property_type_doc", 0] },
							"$property_data.property_details.basic.property_type_id"
						]
					}
				}
			},

			...(propertyTypeId && propertyTypeId !== "null" && propertyTypeId !== "undefined"
				? [
						{
							$match: {
								$or: [
									{
										"property_data.property_details.basic.property_type_id":
											new mongoose.Types.ObjectId(propertyTypeId)
									},
									{
										"property_data.property_details.basic.property_type_id._id":
											new mongoose.Types.ObjectId(propertyTypeId)
									}
								]
							}
						}
					]
				: []),

			{ $sort: { createdAt: -1 } },
			{
				$facet: {
					data: [{ $skip: skip }, { $limit: limit }],
					totalCount: [{ $count: "count" }]
				}
			}
		];

		const [aggregationResult] = await WishlistPropertyModel.aggregate(pipeline);

		const data = aggregationResult?.data || [];
		const totalItems = aggregationResult?.totalCount?.[0]?.count || 0;
		const totalPages = Math.ceil(totalItems / limit);

		const finalResult = await Promise.all(
			data.map(async (item: any) => {
				const propDoc = item.property_data;
				const propId = propDoc?._id;
				const typeId =
					propDoc?.property_details?.basic?.property_type_id?._id ||
					propDoc?.property_details?.basic?.property_type_id;

				let totalAvailable = 0;
				if (typeId) {
					totalAvailable = await PropertyModel.countDocuments({
						"property_details.basic.property_type_id": typeId,
						is_active: true
					});
				}

				// Check send request status
				const userRequest = userDetails ? await findRequestProperty(propId as string, userDetails as any) : [];
				const isSendRequest = userRequest.length > 0;
				const sendRequestStatus = userRequest[0]?.status || null;

				// Calculate actual match score if tenant preferences exist
				let matchScore: number | null = null;
				let matchBreakdown: any = null;
				let matchReasons: any = null;

				if (preferenceResolution.matchingState === "scored" && preferenceResolution.tenantPrefs) {
					const scored = calculatePropertyMatchScore(propDoc, preferenceResolution.tenantPrefs);
					matchScore = scored.score;
					matchBreakdown = scored.breakdown;
					matchReasons = scored.reasons;
				}

				const enrichedPropertyData = {
					...propDoc,
					is_send_request: isSendRequest,
					send_request_status: sendRequestStatus,
					is_wishlist: true,
					matchScore,
					matchPercentage: matchScore,
					matching_percentage: matchScore,
					matchBreakdown,
					matchReasons
				};

				return {
					_id: item._id,
					property_details: enrichedPropertyData,
					matchScore,
					matchPercentage: matchScore,
					matching_percentage: matchScore,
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

	// try {
	// 	const userDetails = await getDetailsByEmail(req.user.email);
	// 	const page = parseInt(req.params.page as string) || 1;
	// 	const limit = parseInt(req.params.limit as string) || 10;
	// 	const skip = (page - 1) * limit;

	// 	const propertyTypeId = req.params.id; // The ID you want to filter by
	// 	const pipeline: any[] = [
	// 		// 1. Initial match for specific user
	// 		{ $match: { user_object_id: userDetails?._id } },

	// 		// 2. Join with Property collection
	// 		{
	// 			$lookup: {
	// 				from: "properties", // Ensure this matches your actual collection name
	// 				localField: "property_object_id",
	// 				foreignField: "_id",
	// 				as: "property_data"
	// 			}
	// 		},
	// 		{ $unwind: "$property_data" },

	// 		// // 3. Filter by propertyTypeId (Crucial step)
	// 		// ...(propertyTypeId ? [{
	// 		// 	$match: {
	// 		// 		"property_data.property_details.basic.property_type_id": new mongoose.Types.ObjectId(propertyTypeId as string)
	// 		// 	}
	// 		// }] : []),

	// 		...(propertyTypeId && propertyTypeId !== 'null' && propertyTypeId !== 'undefined' ? [{
	// 			$match: {
	// 				"property_data.property_details.basic.property_type_id": new mongoose.Types.ObjectId(propertyTypeId)
	// 			}
	// 		}] : []),
	// 		// 4. Sort and Paginate using Facet
	// 		{ $sort: { createdAt: -1 } },
	// 		{
	// 			$facet: {
	// 				data: [{ $skip: skip }, { $limit: limit }],
	// 				totalCount: [{ $count: "count" }]
	// 			}
	// 		}
	// 	];

	// 	const [aggregationResult] = await WishlistPropertyModel.aggregate(pipeline);

	// 	// Destructure results safely
	// 	const data = aggregationResult?.data || [];
	// 	const totalItems = aggregationResult?.totalCount[0]?.count || 0;
	// 	const totalPages = Math.ceil(totalItems / limit);

	// 	// 5. Final mapping for counts and response
	// 	const finalResult = await Promise.all(data.map(async (item: any) => {
	// 		const typeId = item.property_data?.property_details?.basic?.property_type_id;

	// 		let totalAvailable = 0;
	// 		if (typeId) {
	// 			totalAvailable = await PropertyModel.countDocuments({
	// 				"property_details.basic.property_type_id": typeId,
	// 				is_active: true
	// 			});
	// 		}

	// 		return {
	// 			_id: item._id,
	// 			property_details: item.property_data,
	// 			count: "$totalCount"
	// 		};
	// 	}));

	// 	return res.status(StatusCodes.OK).json({
	// 		message: "Properties retrieved successfully",
	// 		result: finalResult,
	// 		pagination: { totalItems, totalPages, currentPage: page, limit }
	// 	});

	// } catch (error) {
	// 	console.error("Error in listWishlistProperty:", error);
	// 	return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
	// 		message: MESSAGE.error,
	// 		error: error
	// 	});
	// }
};

export const listcategoryWishlistProperty = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);

		// Parse pagination params with defaults
		const userId = userDetails?._id; // ObjectId

		const groupedWishlist = await WishlistPropertyModel.aggregate([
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
					from: "properties",
					localField: "property_object_id",
					foreignField: "_id",
					as: "property"
				}
			},
			// 3. Unwind property array (lookup returns an array, we need an object)
			{
				$unwind: "$property"
			},
			// 4. Join with Property Type Collection to get the Type details (e.g., "saarthi")
			// Note: 'propertytypes' must be your actual collection name for Property Types
			{
				$lookup: {
					from: "property_types",
					localField: "property.property_details.basic.property_type_id",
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

		// const groupedWishlist = await WishlistPropertyModel.aggregate([
		// 	// Step 1: Filter only active wishlists for this user
		// 	{
		// 		$match: {
		// 			user_object_id: userId,
		// 			status: "ACTIVE",
		// 			is_active: true
		// 		}
		// 	},
		// 	// Step 2: Lookup just the property type (very light)
		// 	{
		// 		$lookup: {
		// 			from: "property_types",                      // ← collection name of property_type_id docs
		// 			localField: "property_object_id.property_details.basic.property_type_id",
		// 			foreignField: "_id",
		// 			as: "propertyType"
		// 		}
		// 	},
		// 	// Step 3: Unwind (since it's 1:1 relationship)
		// 	{
		// 		$unwind: {
		// 			path: "$propertyType",
		// 			preserveNullAndEmptyArrays: false           // skip if type not found
		// 		}
		// 	},
		// 	// Step 4: Group by property type
		// 	{
		// 		$group: {
		// 			_id: "$propertyType._id",
		// 			propertyType: { $first: "$propertyType" },   // keep full type document
		// 			count: { $sum: 1 }
		// 		}
		// 	},
		// 	// Step 5: Sort by count (descending) or by name, etc.
		// 	{
		// 		$sort: { count: -1 }
		// 	},
		// 	// Step 6: Shape the final output (optional but cleaner)
		// 	{
		// 		$project: {
		// 			_id: 0,
		// 			propertyTypeId: "$_id",
		// 			name: "$propertyType.name",
		// 			slug: "$propertyType.slug",
		// 			description: "$propertyType.description",
		// 			img: "$propertyType.img",
		// 			totalWishlisted: "$count"
		// 		}
		// 	}
		// ]);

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

// *************************************Masters***********************************************
export const propertyMasterList = async (req: Request, res: Response): Promise<any> => {
	const { data } = req.params;
	console.log("data ::: ", data);

	try {
		let result: any = {};

		if (data) {
			const types = data.split(",");

			for (let type of types) {
				const trimmedType = type.trim();
				const propertyList = await PropertMasterModel.find({ type: trimmedType }).sort({ createdAt: -1, _id: -1 }).lean();
				result[trimmedType] = propertyList;
			}
		} else {
			const allProperties = await PropertMasterModel.find().sort({ createdAt: -1, _id: -1 }).lean();

			// Simple grouping by type without additional metadata
			allProperties.forEach((property) => {
				if (!result[property.type]) {
					result[property.type] = [];
				}
				result[property.type].push(property);
			});
		}

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: result
		});
	} catch (error) {
		console.error("Error fetching property master list:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			message: MESSAGE.get.fail,
			error: error
		});
	}
};

export const propertyMasterCreate = async (req: Request, res: Response): Promise<any> => {
	try {
		const { type, data } = req.body;

		if (!type || typeof type !== "string") {
			return res.status(StatusCodes.BAD_REQUEST).json({ message: "Invalid or missing 'type'." });
		}
		if (!Array.isArray(data) || data.length === 0) {
			return res.status(StatusCodes.BAD_REQUEST).json({ message: "Invalid or missing 'data' array." });
		}

		const incoming = data.map((item: any) => {
			if (!item || typeof item.name !== "string" || item.name.trim().length < 3) {
				throw new Error("Each item must have a 'name' string of at least 3 characters.");
			}
			const name = item.name.trim();
			const slug = slugify(name, { lower: true, strict: true });
			return {
				name,
				slug,
				description: item.description ?? null,
				is_active: typeof item.is_active === "boolean" ? item.is_active : true
			};
		});

		const existingDoc = await PropertyMasterModel.findOne({ type }, { "data.slug": 1 }).lean();

		const existingSlugs = new Set<string>((existingDoc?.data ?? []).map((d: any) => d.slug));

		const toUpdate = incoming.filter((it: any) => existingSlugs.has(it.slug));
		const toInsert = incoming.filter((it: any) => !existingSlugs.has(it.slug));
		const bulkOps: any[] = [];
		for (const it of toUpdate) {
			bulkOps.push({
				updateOne: {
					filter: { type, "data.slug": it.slug },
					update: {
						$set: {
							// update only fields you want to change in the array element
							"data.$.name": it.name,
							"data.$.description": it.description,
							"data.$.is_active": it.is_active
						}
					}
				}
			});
		}

		let resultDoc: any = null;
		if (toInsert.length > 0) {
			// Use findOneAndUpdate with upsert: if doc doesn't exist, create it with data array
			resultDoc = await PropertyMasterModel.findOneAndUpdate(
				{ type },
				{
					$push: { data: { $each: toInsert } },
					$setOnInsert: { type } // ensure type is set on insert
				},
				{ new: true, upsert: true }
			).lean();
		} else {
			// If nothing inserted, fetch the updated document to return latest state
			resultDoc = await PropertyMasterModel.findOne({ type }).lean();
		}

		return res.status(StatusCodes.OK).json({
			message: "Success",
			result: resultDoc
		});
	} catch (err) {
		console.error("propertyMasterCreate error:", err);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			message: "Internal server error"
		});
	}
};

export const propertyMasterDelete = async (req: Request, res: Response): Promise<any> => {
	const { type, slug } = req.params;
	try {
		const isDeleted = await PropertMasterModel.findOneAndUpdate(
			{ type },
			{ $pull: { data: { slug } } },
			{ new: true }
		);
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.delete.succ,
			result: isDeleted
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.delete.fail,
			error: error
		});
	}
};
// ****************************CMS************************************************************************

export const listfeaturedProperty = async (req: Request, res: Response): Promise<any> => {
	try {
		const faqList = await PropertyModel.find({ is_cms_featured: true, is_active: true, status: "APPROVED" })
			.populate({ path: "created_by" })
			.populate({ path: "property_details.basic.property_type_id" })
			.sort({ createdAt: -1 })
			.lean();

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

export const featuredPropertyList = async (req: Request, res: Response): Promise<any> => {
	try {
		const faqList = await PropertyModel.find({ status: { $ne: "DRAFT" } })
			.populate({ path: "created_by" })
			.populate({ path: "property_details.basic.property_type_id" })
			.sort({ createdAt: -1 })
			.lean();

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

export const addfeaturedProperty = async (req: Request, res: Response): Promise<any> => {
	const { property_id } = req.body;

	try {
		const result = await PropertyModel.findOneAndUpdate({ _id: property_id }, [
			{ $set: { is_cms_featured: { $not: "$is_cms_featured" } } }
		]);

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: result
		});
	} catch (error) {
		console.error(error);
		return res.status(500).json({ error: "Internal server error" });
	}
};


export const saveDraftProperty = async (req: Request, res: Response): Promise<any> => {
	try {
		const propertyId = req.body.property_object_id || req.body._id;
		const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
		const userFullDetails = await getDetailsByEmail(req.user.email);

		if (!userDetails?._id && !userFullDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				success: false,
				message: "Unauthorized"
			});
		}

		const {
			property_details = {},
			property_owner,
			owner_authority_confirmed,
			current_step,
			completed_steps
		} = req.body;

		const rawBasic = { ...(property_details?.basic || {}) };
		// Avoid Mongoose ObjectId cast error if property_type_id is empty in a partial draft
		if (!rawBasic.property_type_id || !mongoose.Types.ObjectId.isValid(rawBasic.property_type_id)) {
			delete rawBasic.property_type_id;
		}
		rawBasic.is_available_for_rent = false;

		const propertyOwner = resolvePropertyOwner(property_owner, userFullDetails);

		if (propertyId && mongoose.Types.ObjectId.isValid(propertyId)) {
			const existing = await PropertyModel.findById(propertyId).lean();
			if (!existing) {
				return res.status(StatusCodes.NOT_FOUND).json({
					success: false,
					message: "Draft property not found"
				});
			}

			// Do not downgrade already SUBMITTED / APPROVED / IN_PROGRESS properties to DRAFT
			const nextStatus = existing.status === "DRAFT" || !existing.status ? "DRAFT" : existing.status;

			const updateData: any = {
				property_owner: propertyOwner,
				is_complete: false,
				status: nextStatus
			};
			if (owner_authority_confirmed !== undefined) updateData.owner_authority_confirmed = Boolean(owner_authority_confirmed);
			if (property_details.basic !== undefined) updateData["property_details.basic"] = rawBasic;
			if (property_details.rent_details !== undefined) updateData["property_details.rent_details"] = property_details.rent_details;
			if (property_details.features !== undefined) updateData["property_details.features"] = property_details.features;
			if (property_details.accessibility !== undefined) updateData["property_details.accessibility"] = property_details.accessibility;
			if (property_details.interior !== undefined) updateData["property_details.interior"] = property_details.interior;
			if (property_details.outdoor !== undefined) updateData["property_details.outdoor"] = property_details.outdoor;
			if (property_details.additional_information !== undefined) updateData["property_details.additional_information"] = property_details.additional_information;
			if (property_details.amenities_features !== undefined) updateData["property_details.amenities_features"] = property_details.amenities_features;
			if (property_details.nearby_amenities !== undefined) updateData["property_details.nearby_amenities"] = property_details.nearby_amenities;
			if (property_details.documents !== undefined) {
				if (property_details.documents.images !== undefined) updateData["property_details.documents.images"] = property_details.documents.images;
				if (property_details.documents.videos !== undefined) updateData["property_details.documents.videos"] = property_details.documents.videos;
				if (property_details.documents.floor_plans !== undefined) updateData["property_details.documents.floor_plans"] = property_details.documents.floor_plans;
			}

			const mergedDraftDoc = {
				property_details: {
					...(existing.property_details || {}),
					...(property_details.basic !== undefined ? { basic: rawBasic } : {}),
					...(property_details.rent_details !== undefined ? { rent_details: property_details.rent_details } : {}),
					...(property_details.features !== undefined ? { features: property_details.features } : {}),
					...(property_details.accessibility !== undefined ? { accessibility: property_details.accessibility } : {}),
					...(property_details.interior !== undefined ? { interior: property_details.interior } : {}),
					...(property_details.outdoor !== undefined ? { outdoor: property_details.outdoor } : {}),
					...(property_details.additional_information !== undefined
						? { additional_information: property_details.additional_information }
						: {}),
					...(property_details.documents !== undefined
						? {
								documents: {
									...(existing.property_details?.documents || {}),
									...property_details.documents
								}
							}
						: {})
				},
				owner_authority_confirmed:
					owner_authority_confirmed !== undefined
						? Boolean(owner_authority_confirmed)
						: existing.owner_authority_confirmed,
				is_complete: false
			};
			const mergedCompletedInput =
				completed_steps !== undefined
					? Array.from(
							new Set([
								...(Array.isArray(existing.completed_steps) ? existing.completed_steps : []),
								...normalizeStepArray(completed_steps)
							])
						)
					: undefined;
			const stepProgress = resolvePropertyStepProgress(mergedDraftDoc, current_step, mergedCompletedInput);
			updateData.current_step = stepProgress.current_step;
			updateData.completed_steps = stepProgress.completed_steps;
			updateData.total_steps = stepProgress.total_steps;
			updateData.completed_step_count = stepProgress.completed_step_count;

			const updated = await PropertyModel.findByIdAndUpdate(propertyId, { $set: updateData }, {
				new: true,
				runValidators: false
			});

			return res.status(StatusCodes.OK).json({
				success: true,
				message: "Draft saved successfully",
				data: updated
			});
		}

		const shortId = await generateShortId(6);
		const draftDetails = {
			basic: rawBasic,
			rent_details: property_details.rent_details || {},
			features: property_details.features || {},
			accessibility: property_details.accessibility || {},
			interior: property_details.interior || {},
			outdoor: property_details.outdoor || {},
			additional_information: property_details.additional_information || {},
			amenities_features: property_details.amenities_features || [],
			nearby_amenities: property_details.nearby_amenities || [],
			...(property_details.documents ? { documents: property_details.documents } : {})
		};
		const stepProgress = resolvePropertyStepProgress(
			{
				property_details: draftDetails,
				owner_authority_confirmed: Boolean(owner_authority_confirmed),
				is_complete: false
			},
			current_step,
			completed_steps
		);
		const draftDoc = new PropertyModel({
			property_id: shortId,
			created_by: userFullDetails?._id || userDetails?._id,
			property_owner: propertyOwner,
			owner_authority_confirmed: Boolean(owner_authority_confirmed),
			is_complete: false,
			...stepProgress,
			is_active: true,
			status: "DRAFT",
			property_details: draftDetails
		});

		const saved = await draftDoc.save({ validateBeforeSave: false });
		return res.status(StatusCodes.CREATED).json({
			success: true,
			message: "Draft saved successfully",
			data: saved
		});
	} catch (error: any) {
		console.error("Error saving draft property:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: error?.message || "Failed to save draft property"
		});
	}
};

export const adminPropertyList = async (req: Request, res: Response): Promise<any> => {
	try {
		const page = Math.max(1, parseInt(String(req.query.page || "1"), 10));
		const limit = Math.max(1, parseInt(String(req.query.limit || "10"), 10));
		const statusFilter = String(req.query.status || "ALL").toUpperCase();
		const search = String(req.query.search || "").trim();

		const andConditions: any[] = [{ status: { $ne: "DRAFT" } }];

		if (statusFilter === "SUBMITTED") {
			andConditions.push({
				$or: [
					{ status: "SUBMITTED" },
					{ status: null },
					{ status: { $exists: false } }
				]
			});
		} else if (["APPROVED", "REJECTED"].includes(statusFilter)) {
			andConditions.push({ status: statusFilter });
		}

		if (search) {
			const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
			andConditions.push({
				$or: [
					{ "property_details.basic.listing_headline": { $regex: escaped, $options: "i" } },
					{ "property_details.basic.property_name": { $regex: escaped, $options: "i" } },
					{ "property_details.basic.full_address": { $regex: escaped, $options: "i" } },
					{ "property_details.basic.subrup": { $regex: escaped, $options: "i" } },
					{ "property_owner.first_name": { $regex: escaped, $options: "i" } },
					{ "property_owner.last_name": { $regex: escaped, $options: "i" } },
					{ "property_owner.email": { $regex: escaped, $options: "i" } }
				]
			});
		}

		const query: any = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };

		const skip = (page - 1) * limit;
		const [data, total] = await Promise.all([
			PropertyModel.find(query)
				.populate({ path: "created_by", select: "first_name last_name email role phone_number" })
				.populate({ path: "property_details.basic.property_type_id" })
				.sort({ createdAt: -1 })
				.skip(skip)
				.limit(limit)
				.lean(),
			PropertyModel.countDocuments(query)
		]);

		return res.status(StatusCodes.OK).json({
			success: true,
			message: MESSAGE.get.succ,
			result: {
				data,
				pagination: {
					total,
					page,
					limit,
					totalPages: Math.max(1, Math.ceil(total / limit))
				}
			}
		});
	} catch (error: any) {
		console.error("Error listing admin properties:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: error?.message || "Failed to load properties"
		});
	}
};

export const adminVerifyProperty = async (req: Request, res: Response): Promise<any> => {
	try {
		const propertyId = String(req.params.propertyId || "");
		const status = String(req.body?.status || "").toUpperCase();
		const rejectionReason = String(req.body?.rejection_reason || "").trim();

		if (!mongoose.Types.ObjectId.isValid(propertyId)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "Invalid property ID"
			});
		}

		if (!["APPROVED", "REJECTED", "SUBMITTED"].includes(status)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "Status must be APPROVED, REJECTED, or SUBMITTED"
			});
		}

		if (status === "REJECTED" && !rejectionReason) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: "Rejection reason is required when rejecting a property"
			});
		}

		const updateFields: Record<string, any> = { status };
		if (status === "APPROVED") {
			updateFields.is_active = true;
			updateFields.rejection_reason = null;
			updateFields["property_details.basic.is_available_for_rent"] = true;
		} else if (status === "REJECTED") {
			updateFields.rejection_reason = rejectionReason;
			updateFields["property_details.basic.is_available_for_rent"] = false;
		} else if (status === "SUBMITTED") {
			updateFields.rejection_reason = null;
		}

		const updated = await PropertyModel.findByIdAndUpdate(
			propertyId,
			{ $set: updateFields },
			{ new: true }
		).lean();

		if (!updated) {
			return res.status(StatusCodes.NOT_FOUND).json({
				success: false,
				message: "Property not found"
			});
		}

		if (updated.created_by) {
			try {
				const propName = updated?.property_details?.basic?.property_name || "Your property";
				const statusLabel =
					status === "APPROVED"
						? "approved and is now visible to renters"
						: status === "REJECTED"
							? `rejected. Reason: ${rejectionReason}. Please update and resubmit your property for review`
							: "moved back to Submitted";
				await notifyUsers({
					userIds: [updated.created_by],
					title: `Property ${status === "APPROVED" ? "Approved" : status === "REJECTED" ? "Rejected" : "Verification Update"}`,
					message: `${propName} has been ${statusLabel}.`,
					clickUrl: "/my-properties",
					data: {
						type: "PROPERTY_VERIFICATION",
						propertyId: String(updated._id),
						status
					}
				});
			} catch (notifErr) {
				console.warn("Property verification notification failed:", notifErr);
			}
		}

		return res.status(StatusCodes.OK).json({
			success: true,
			message: `Property status updated to ${status}`,
			data: updated
		});
	} catch (error: any) {
		console.error("Error verifying property:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: error?.message || "Failed to update property status"
		});
	}
};
