import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../constants/message";
import { uploadImageToS3Service } from "../../../../services/uploadImageS3/UploadImageS3";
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
import { findRequestProperty, findWishlistProperty } from "../../../../utils/helper";
import { PROPERTY_STATUS } from "../../../../constants/status/status";
import { notification } from "../../../../services/notification/notification/notification.service";
import { get } from "axios";


// **********************************************************************************************************
// export const exploerPropertyList = async (req: Request, res: Response): Promise<any> => {
// 	try {
// 		// ========== EXTRACT PARAMETERS ============
// 		const page = parseInt(req.params.page as string);
// 		const limit = parseInt(req.params.limit as string);

// 		const sortBy = 'createdAt';
// 		const sortOrder = 'desc';

// 		const {
// 			start_price,
// 			end_price,
// 			start_size,
// 			end_size,
// 			garages,
// 			bathrooms,
// 			bedrooms,
// 			balcony,
// 			amenities,
// 			search,
// 			search_location,
// 			state,
// 			suburb,
// 			sort_by_price,
// 			property_type,
// 			pets_allowed
// 		} = req.query;

// 		const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);

// 		console.log('🔍 Filter Parameters:', {
// 			page, limit, start_price, end_price, bedrooms, bathrooms, search
// 		});

// 		// ========== 1. BUILD BASE QUERY ============
// 		const baseQuery: any = {
// 			'property_details.basic.is_available_for_rent': true,
// 			is_active: true
// 		};

// 		// Add state filter to base query if provided
// 		if (state) {
// 			baseQuery['property_details.basic.state'] = {
// 				$regex: new RegExp(state as string, 'i')
// 			};
// 		}

// 		// Add suburb filter to base query if provided
// 		if (suburb) {
// 			baseQuery['property_details.basic.subrup'] = {
// 				$regex: new RegExp(suburb as string, 'i')
// 			};
// 		}

// 		// Add property type filter if provided
// 		if (property_type) {
// 			baseQuery['property_details.basic.property_type_id'] = property_type;
// 		}

// 		// ========== 2. FETCH PROPERTIES ============
// 		let properties = await PropertyModel
// 			.find(baseQuery)
// 			.populate({
// 				path: 'created_by',
// 				select: 'email role first_name last_name phone company_details profile_image'
// 			})
// 			.populate({
// 				path: 'property_details.basic.property_type_id',
// 				select: 'name description'
// 			})
// 			.sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
// 			.lean();

// 		console.log(`📊 Total records fetched: ${properties.length}`);

// 		// ========== 3. ENRICH WITH USER-SPECIFIC DATA ============
// 		// const enrichedProperties = await Promise.all(
// 		// 	properties.map(async (item: any) => {
// 		// 		const isRequestProperty = await findRequestProperty(
// 		// 			item._id.toString(),
// 		// 			userDetails as any
// 		// 		);

// 		// 		return {
// 		// 			...item,
// 		// 			is_send_request: isRequestProperty.length > 0,
// 		// 			send_request_status: isRequestProperty[0]?.status || null
// 		// 		};
// 		// 	})
// 		// );

// 		// properties = enrichedProperties;

// 		// ========== 4. APPLY FILTERS ============
// 		let filteredProperties = properties;

// 		// Helper function to safely convert any value to number
// 		const toNumber = (value: any): number => {
// 			if (value === null || value === undefined) return 0;
// 			if (typeof value === 'number') return value;
// 			if (typeof value === 'string') {
// 				const num = parseFloat(value);
// 				return isNaN(num) ? 0 : num;
// 			}
// 			return 0;
// 		};

// 		// ========== PRICE FILTERING AND SORTING ============
// 		if (start_price || end_price || sort_by_price) {
// 			const minPrice = start_price ? toNumber(start_price) : 0;
// 			const maxPrice = end_price ? toNumber(end_price) : Number.MAX_SAFE_INTEGER;

// 			// Validate price inputs
// 			if (isNaN(minPrice) || (end_price && isNaN(maxPrice))) {
// 				console.warn('⚠️ Invalid price values provided');
// 			} else {
// 				// Process each property
// 				const processedProperties = filteredProperties.map(property => {
// 					const weeklyPrice = toNumber(property.property_details?.rent_details?.weekly_rent_price);
// 					const monthlyPrice = toNumber(property.property_details?.rent_details?.monthly_rent_price);

// 					const hasWeekly = !isNaN(weeklyPrice) && weeklyPrice > 0;
// 					const hasMonthly = !isNaN(monthlyPrice) && monthlyPrice > 0;

// 					// Calculate comparable price (weekly equivalent)
// 					let comparablePrice = 0;
// 					if (hasWeekly) {
// 						comparablePrice = weeklyPrice;
// 					} else if (hasMonthly) {
// 						comparablePrice = monthlyPrice / 4; // Approximate weekly from monthly
// 					}

// 					// Check if property is within price range
// 					const isInRange = comparablePrice >= minPrice && comparablePrice <= maxPrice;

// 					return {
// 						property,
// 						weeklyPrice: hasWeekly ? weeklyPrice : null,
// 						monthlyPrice: hasMonthly ? monthlyPrice : null,
// 						comparablePrice,
// 						isInRange,
// 						hasPrice: hasWeekly || hasMonthly
// 					};
// 				});

// 				// Filter out properties without prices or outside range
// 				const validProperties = processedProperties.filter(p => p.hasPrice && p.isInRange);

// 				// Apply sorting if specified
// 				if (sort_by_price && validProperties.length > 0) {
// 					const sortOption = (sort_by_price as string).toUpperCase();

// 					switch (sortOption) {
// 						case 'HTL':
// 							validProperties.sort((a, b) => b.comparablePrice - a.comparablePrice);
// 							console.log('✅ Sorted: High to Low');
// 							break;

// 						case 'LTH':
// 							validProperties.sort((a, b) => a.comparablePrice - b.comparablePrice);
// 							console.log('✅ Sorted: Low to High');
// 							break;

// 						// case 'NEWEST':
// 						// 	validProperties.sort((a, b) => {
// 						// 		const dateA = new Date(a.createdAt || 0).getTime();
// 						// 		const dateB = new Date(b.createdAt || 0).getTime();
// 						// 		return dateB - dateA;
// 						// 	});
// 						// 	console.log('✅ Sorted: Newest First');
// 						// 	break;

// 						default:
// 							console.log(`⚠️ Unknown sort option: ${sort_by_price}`);
// 					}
// 				}

// 				// Extract properties back
// 				filteredProperties = validProperties.map(p => p.property);

// 				console.log(`✅ Price filter applied: ${filteredProperties.length} properties match`);

// 				// Log summary for debugging
// 				if (filteredProperties.length > 0) {
// 					const prices = filteredProperties.map(p => {
// 						const wp = p.property_details?.rent_details?.weekly_rent_price;
// 						const mp = p.property_details?.rent_details?.monthly_rent_price;
// 						return `W:${wp || 'N/A'}, M:${mp || 'N/A'}`;
// 					});
// 					console.log('📊 Price summary:', prices.slice(0, 5)); // Show first 5
// 				}
// 			}
// 		}
// 		// // ========== PRICE FILTER ============
// 		if (start_price || end_price) {
// 			const minPrice = toNumber(start_price);
// 			const maxPrice = toNumber(end_price) || Infinity;

// 			filteredProperties = filteredProperties.filter(item => {
// 				const weeklyPrice = toNumber(item.property_details?.rent_details?.weekly_rent_price);
// 				const monthlyPrice = toNumber(item.property_details?.rent_details?.monthly_rent_price);

// 				return (weeklyPrice >= minPrice && weeklyPrice <= maxPrice) ||
// 					(monthlyPrice >= minPrice && monthlyPrice <= maxPrice);
// 			});
// 			console.log(`✅ After price filter: ${filteredProperties.length} records`);
// 		}
// 		// // ========== SIZE FILTER ============
// 		if (start_size || end_size) {
// 			const minSize = toNumber(start_size);
// 			const maxSize = toNumber(end_size) || Infinity;

// 			filteredProperties = filteredProperties.filter(item => {
// 				const landSize = toNumber(item.property_details?.features?.land_size);
// 				const floorArea = toNumber(item.property_details?.features?.floor_area);

// 				return (landSize >= minSize && landSize <= maxSize) ||
// 					(floorArea >= minSize && floorArea <= maxSize);
// 			});
// 			console.log(`✅ After size filter: ${filteredProperties.length} records`);
// 		}

// 		// // ========== GARAGES/PARKING FILTER ============
// 		if (garages) {
// 			const minGarages = toNumber(garages);
// 			filteredProperties = filteredProperties.filter(item => {
// 				const itemGarages = toNumber(item.property_details?.features?.parking) ||
// 					toNumber(item.property_details?.features?.no_of_garage);
// 				return itemGarages >= minGarages;
// 			});
// 			console.log(`✅ After garages filter: ${filteredProperties.length} records`);
// 		}

// 		// // ========== BATHROOMS FILTER ============
// 		if (bathrooms) {
// 			const minBathrooms = toNumber(bathrooms);
// 			filteredProperties = filteredProperties.filter(item => {
// 				const itemBathrooms = toNumber(item.property_details?.features?.no_of_bathrooms);
// 				return itemBathrooms >= minBathrooms;
// 			});
// 			console.log(`✅ After bathrooms filter: ${filteredProperties.length} records`);
// 		}

// 		// // ========== BEDROOMS FILTER ============
// 		if (bedrooms) {
// 			const minBedrooms = toNumber(bedrooms);
// 			filteredProperties = filteredProperties.filter(item => {
// 				const itemBedrooms = toNumber(item.property_details?.features?.no_of_bedrooms);
// 				return itemBedrooms >= minBedrooms;
// 			});
// 			console.log(`✅ After bedrooms filter: ${filteredProperties.length} records`);
// 		}

// 		// // ========== BALCONY FILTER ============
// 		if (typeof balcony === 'boolean') {
// 			const requiresBalcony = balcony;
// 			filteredProperties = filteredProperties.filter(item => {
// 				return item.property_details?.outdoor?.balcony === requiresBalcony;
// 			});
// 			console.log(`✅ After Balcony filter: ${filteredProperties.length} records`);
// 		}

// 		// // ========== PETS FILTER ============
// 		if (pets_allowed) {
// 			filteredProperties = filteredProperties.filter(item => {
// 				const petStatus = (item.property_details?.additional_information as { pets?: string }).pets;
// 				return petStatus === pets_allowed;
// 			});
// 			console.log(`✅ After pets filter: ${filteredProperties.length} records`);
// 		}

// 		// // ========== AMENITIES FILTER ============
// 		if (amenities) {
// 			let amenitiesList: string[] = [];
// 			if (Array.isArray(amenities)) {
// 				// amenities is already an array, cast it to string[]
// 				amenitiesList = amenities as string[];
// 			} else if (typeof amenities === 'string') {
// 				amenitiesList = amenities.split(',').map(a => a.trim());
// 			}

// 			const validAmenities = amenitiesList
// 				.filter(a => a && typeof a === 'string')
// 				.map(a => a.trim().toLowerCase())
// 				.filter(a => a.length > 0);

// 			console.log('🔍 Filtering by amenities:', validAmenities);

// 			if (validAmenities.length > 0) {
// 				filteredProperties = filteredProperties.filter(item => {
// 					const propertyAmenities = (item as any).property_details?.amenities_features || [];

// 					if (!propertyAmenities || !Array.isArray(propertyAmenities)) {
// 						return false;
// 					}

// 					const normalizedAmenities = propertyAmenities
// 						.filter(a => a != null && typeof a === 'string')
// 						.map(a => a.trim().toLowerCase());

// 					// Use .some() for OR logic (any amenity matches)
// 					const hasAnyAmenity = validAmenities.some(reqAmenity =>
// 						normalizedAmenities.some(propAmenity =>
// 							propAmenity.includes(reqAmenity) || reqAmenity.includes(propAmenity)
// 						)
// 					);

// 					return hasAnyAmenity;
// 				});

// 				console.log(`✅ After amenities filter: ${filteredProperties.length} records`);
// 			}
// 		}

// 		// // ========== SEARCH FILTER ============
// 		if (search && typeof search === 'string') {
// 			const searchTerm = search.toLowerCase().trim();

// 			filteredProperties = filteredProperties.filter(item => {
// 				const propertyName = (item.property_details?.basic?.property_name || '').toLowerCase();
// 				const fullAddress = (item.property_details?.basic?.full_address || '').toLowerCase();
// 				const suburb = (item.property_details?.basic?.suburb || '').toLowerCase();
// 				const state = (item.property_details?.basic?.state || '').toLowerCase();
// 				// const region = (item.property_details?.basic?.region_area || '').toLowerCase();
// 				const country = (item.property_details?.basic?.country || '').toLowerCase();
// 				const description = (item.property_details?.additional_information?.description || '').toLowerCase();
// 				// const propertyNo = (item.property_no || '').toLowerCase();
// 				const propertyId = (item.property_id || '').toLowerCase();

// 				return propertyName.includes(searchTerm) ||
// 					fullAddress.includes(searchTerm) ||
// 					suburb.includes(searchTerm) ||
// 					state.includes(searchTerm) ||
// 					// region.includes(searchTerm) ||
// 					country.includes(searchTerm) ||
// 					description.includes(searchTerm) ||
// 					// propertyNo.includes(searchTerm) ||
// 					propertyId.includes(searchTerm);
// 			});
// 			console.log(`✅ After search filter: ${filteredProperties.length} records`);
// 		}

// 		if (search_location && typeof search_location === 'string') {
// 			const searchTerm = search_location.toLowerCase().trim();

// 			filteredProperties = filteredProperties.filter(item => {
// 				const propertyName = (item.property_details?.basic?.property_name || '').toLowerCase();
// 				const fullAddress = (item.property_details?.basic?.full_address || '').toLowerCase();
// 				const suburb = (item.property_details?.basic?.suburb || '').toLowerCase();
// 				const state = (item.property_details?.basic?.state || '').toLowerCase();
// 				// const region = (item.property_details?.basic?.region_area || '').toLowerCase();
// 				const country = (item.property_details?.basic?.country || '').toLowerCase();
// 				const description = (item.property_details?.additional_information?.description || '').toLowerCase();
// 				// const propertyNo = (item.property_no || '').toLowerCase();
// 				const propertyId = (item.property_id || '').toLowerCase();

// 				return propertyName.includes(searchTerm) ||
// 					fullAddress.includes(searchTerm) ||
// 					suburb.includes(searchTerm) ||
// 					state.includes(searchTerm) ||
// 					// region.includes(searchTerm) ||
// 					country.includes(searchTerm) ||
// 					description.includes(searchTerm) ||
// 					// propertyNo.includes(searchTerm) ||
// 					propertyId.includes(searchTerm);
// 			});

// 			console.log(`✅ After search filter: ${filteredProperties.length} records`);
// 		}

// 		// ========== 5. PAGINATION ============
// 		const totalRecords = filteredProperties.length;
// 		const totalPages = Math.ceil(totalRecords / limit);
// 		const startIndex = (page - 1) * limit;
// 		const endIndex = startIndex + limit;
// 		const paginatedData = filteredProperties.slice(startIndex, endIndex);

// 		// // ========== 6. RETURN RESPONSE ============
// 		return res.status(StatusCodes.OK).json({
// 			success: true,
// 			message: "Property listings fetched successfully",
// 			result: paginatedData,
// 			pagination: {
// 				current_page: page,
// 				page_size: limit,
// 				total_records: totalRecords,
// 				total_pages: totalPages,
// 				has_next_page: page < totalPages,
// 				has_previous_page: page > 1
// 			},
// 		});

// 	} catch (error) {
// 		console.error('Error in filterWishlistProperty:', error);
// 		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
// 			success: false,
// 			message: MESSAGE.custom("Property fetch unsuccessful!"),
// 			error: error instanceof Error ? error.message : 'Unknown error occurred'
// 		});
// 	}
// };
// *********************************
// *********************************
// export const exploerPropertyList = async (req: Request, res: Response): Promise<any> => {
// 	try {
// 		const page = parseInt(req.params.page);
// 		const limit = parseInt(req.params.limit);

// 		const {
// 			start_price,
// 			end_price,
// 			start_size,
// 			end_size,
// 			garages,
// 			bathrooms,
// 			bedrooms,
// 			balcony,
// 			amenities,
// 			search,
// 			search_location,
// 			state,
// 			suburb,
// 			sort_by_price,
// 			property_type,
// 			pets_allowed,
// 			lat,
// 			lng
// 		} = req.query;

// 		// =======================
// 		// 1. DYNAMIC QUERY BUILDER
// 		// =======================
// 		const query: any = {
// 			"property_details.basic.is_available_for_rent": true,
// 			is_active: true
// 		};

// 		// ---------- Location Filters ----------
// 		if (state) {
// 			query["property_details.basic.state"] = { $regex: state, $options: "i" };
// 		}

// 		if (suburb) {
// 			query["property_details.basic.suburb"] = { $regex: suburb, $options: "i" };
// 		}

// 		// ---------- Property Type ----------
// 		if (property_type) {
// 			query["property_details.basic.property_type_id"] = property_type;
// 		}

// 		// ---------- Bedrooms Filter ----------
// 		if (bedrooms) {
// 			query["property_details.features.no_of_bedrooms"] = {
// 				$gte: Number(bedrooms)
// 			};
// 		}

// 		// ---------- Bathrooms Filter ----------
// 		if (bathrooms) {
// 			query["property_details.features.no_of_bathrooms"] = {
// 				$gte: Number(bathrooms)
// 			};
// 		}

// 		// ---------- Garages ----------
// 		if (garages) {
// 			query.$or = [
// 				{ "property_details.features.parking": { $gte: Number(garages) } },
// 				{ "property_details.features.no_of_garage": { $gte: Number(garages) } }
// 			];
// 		}

// 		// ---------- Balcony ----------
// 		if (balcony !== undefined) {
// 			query["property_details.outdoor.balcony"] = balcony === "true";
// 		}

// 		// ---------- Pets Allowed ----------
// 		if (pets_allowed) {
// 			query["property_details.additional_information.pets"] = pets_allowed;
// 		}

// 		// --------- Size Filter ---------
// 		if (start_size || end_size) {
// 			const min = Number(start_size) || 0;
// 			const max = Number(end_size) || Number.MAX_SAFE_INTEGER;

// 			query.$or = [
// 				{ "property_details.features.land_size": { $gte: min, $lte: max } },
// 				{ "property_details.features.floor_area": { $gte: min, $lte: max } }
// 			];
// 		}

// 		// ---------- Amenities (OR Matching) ----------
// 		if (amenities) {
// 			const amenityArray =
// 				typeof amenities === "string"
// 					? amenities.split(",").map(a => a.trim().toLowerCase())
// 					: amenities;

// 			query["property_details.amenities_features"] = {
// 				$in: (amenityArray as any[]).map((a: any) => new RegExp(a, "i"))
// 			};
// 		}

// 		// ---------- Search Fields ----------
// 		const buildSearchQuery = (term: string) => ({
// 			$or: [
// 				{ "property_details.basic.property_name": { $regex: term, $options: "i" } },
// 				// { "property_details.basic.full_address": { $regex: term, $options: "i" } },
// 				// { "property_details.basic.suburb": { $regex: term, $options: "i" } },
// 				// { "property_details.basic.state": { $regex: term, $options: "i" } },
// 				// { "property_details.basic.country": { $regex: term, $options: "i" } },
// 				// { "property_details.additional_information.description": { $regex: term, $options: "i" } },
// 				// { property_id: { $regex: term, $options: "i" } }
// 			]
// 		});

// 		if (search) {
// 			query.$and = [buildSearchQuery(search as string)];
// 		}

// 		if (search_location) {
// 			query.$and = [buildSearchQuery(search_location as string)];
// 		}

// 		// if (lat && lng) {
// 		// 	const lat = Number(lat);
// 		// 	const lng = Number(lng);

// 		// 	const radiusKm = 10;
// 		// 	const radiusInRadians = radiusKm / 6378.1;

// 		// 	query["property_details.basic.location"] = {
// 		// 		$geoWithin: {
// 		// 			$centerSphere: [[lng, lat], radiusInRadians]
// 		// 		}
// 		// 	};
// 		// }
// 		// ===============================
// 		// 2. PRICE FILTERING
// 		// ===============================
// 		if (start_price || end_price) {
// 			const min = Number(start_price) || 0;
// 			const max = Number(end_price) || Number.MAX_SAFE_INTEGER;

// 			query.$or = [
// 				{
// 					"property_details.rent_details.weekly_rent_price": {
// 						$gte: min,
// 						$lte: max
// 					}
// 				},
// 				{
// 					"property_details.rent_details.monthly_rent_price": {
// 						$gte: min * 4,
// 						$lte: max * 4
// 					}
// 				}
// 			];
// 		}

// 		// ===============================
// 		// 3. SORTING (HTL, LTH, NEWEST, OLDEST)
// 		// ===============================
// 		let sortOption: any = { createdAt: -1 }; // default NEWEST

// 		if (req.query.lat && req.query.lng) {
// 			sortOption = { createdAt: -1 };
// 		} else {
// 			if (sort_by_price) {
// 				const sort = String(sort_by_price).toUpperCase();

// 				if (sort === "HTL") {
// 					sortOption = { "property_details.rent_details.weekly_rent_price": -1 };
// 				}
// 				else if (sort === "LTH") {
// 					sortOption = { "property_details.rent_details.weekly_rent_price": 1 };
// 				}
// 				else if (sort === "NEWEST") {
// 					sortOption = { createdAt: -1 };
// 				}
// 				else if (sort === "OLDEST") {
// 					sortOption = { createdAt: 1 };
// 				}
// 			}
// 		}

// 		// ===============================
// 		// 4. FETCH DATA WITH PAGINATION
// 		// ===============================
// 		const totalRecords = await PropertyModel.countDocuments(query);

// 		const properties = await PropertyModel.find(query)
// 			.populate({
// 				path: "created_by",
// 				select: "email role first_name last_name phone company_details profile_image"
// 			})
// 			.populate({
// 				path: "property_details.basic.property_type_id",
// 				select: "name description"
// 			})
// 			.sort(sortOption)
// 			.skip((page - 1) * limit)
// 			.limit(limit)
// 			.lean();

// 		// ===============================
// 		// 5. RESPONSE
// 		// ===============================
// 		return res.status(StatusCodes.OK).json({
// 			success: true,
// 			message: "Property listings fetched successfully",
// 			result: properties,
// 			pagination: {
// 				current_page: page,
// 				page_size: limit,
// 				total_records: totalRecords,
// 				total_pages: Math.ceil(totalRecords / limit),
// 				has_next_page: page < Math.ceil(totalRecords / limit),
// 				has_previous_page: page > 1,
// 			},
// 		});

// 	} catch (error: any) {
// 		console.error("❌ Error in explorerPropertyList:", error);

// 		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
// 			success: false,
// 			message: "Property fetch unsuccessful!",
// 		});
// 	}
// };
// *********************************
// *********************************
export const exploerPropertyList = async (req: Request, res: Response): Promise<any> => {
	try {
		const page = parseInt(req.params.page);
		const limit = parseInt(req.params.limit);

		// Get user details for request/wishlist status
		const userDetails = req.user?.email ? await getDetailsByEmail(req.user.email) : null;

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
			lat,
			lng
		} = req.query;

		// =======================
		// 1. DYNAMIC QUERY BUILDER
		// =======================
		const query: any = {
			"property_details.basic.is_available_for_rent": true,
			is_active: true
		};

		// ---------- Location Filters ----------
		if (state) {
			query["property_details.basic.state"] = { $regex: state, $options: "i" };
		}

		if (suburb) {
			query["property_details.basic.suburb"] = { $regex: suburb, $options: "i" };
		}

		// ---------- Property Type ----------
		if (property_type) {
			query["property_details.basic.property_type_id"] = property_type;
		}

		// ---------- Bedrooms Filter ----------
		if (bedrooms) {
			query["property_details.features.no_of_bedrooms"] = {
				$gte: Number(bedrooms)
			};
		}

		// ---------- Bathrooms Filter ----------
		if (bathrooms) {
			query["property_details.features.no_of_bathrooms"] = {
				$gte: Number(bathrooms)
			};
		}

		// ---------- Garages ----------
		if (garages) {
			query.$or = [
				{ "property_details.features.parking": { $gte: Number(garages) } },
				{ "property_details.features.no_of_garage": { $gte: Number(garages) } }
			];
		}

		// ---------- Balcony ----------
		if (balcony !== undefined) {
			query["property_details.outdoor.balcony"] = balcony === "true";
		}

		// ---------- Pets Allowed ----------
		if (pets_allowed) {
			query["property_details.additional_information.pets"] = pets_allowed;
		}

		// --------- Size Filter ---------
		if (start_size || end_size) {
			const min = Number(start_size) || 0;
			const max = Number(end_size) || Number.MAX_SAFE_INTEGER;

			query.$or = [
				{ "property_details.features.land_size": { $gte: min, $lte: max } },
				{ "property_details.features.floor_area": { $gte: min, $lte: max } }
			];
		}

		// ---------- Amenities (OR Matching) ----------
		if (amenities) {
			const amenityArray =
				typeof amenities === "string"
					? amenities.split(",").map(a => a.trim().toLowerCase())
					: amenities;

			query["property_details.amenities_features"] = {
				$in: (amenityArray as any[]).map((a: any) => new RegExp(a, "i"))
			};
		}

		// ---------- Search Fields ----------
		const buildSearchQuery = (term: string) => ({
			$or: [
				{ "property_details.basic.property_name": { $regex: term, $options: "i" } },
				// { "property_details.basic.full_address": { $regex: term, $options: "i" } },
				// { "property_details.basic.suburb": { $regex: term, $options: "i" } },
				// { "property_details.basic.state": { $regex: term, $options: "i" } },
				// { "property_details.basic.country": { $regex: term, $options: "i" } },
				// { "property_details.additional_information.description": { $regex: term, $options: "i" } },
				// { property_id: { $regex: term, $options: "i" } }
			]
		});

		if (search) {
			query.$and = [buildSearchQuery(search as string)];
		}

		if (search_location) {
			query.$and = [buildSearchQuery(search_location as string)];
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
		if (start_price || end_price) {
			const min = Number(start_price) || 0;
			const max = Number(end_price) || Number.MAX_SAFE_INTEGER;

			query.$or = [
				{
					"property_details.rent_details.weekly_rent_price": {
						$gte: min,
						$lte: max
					}
				},
				{
					"property_details.rent_details.monthly_rent_price": {
						$gte: min * 4,
						$lte: max * 4
					}
				}
			];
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
			const a =
				Math.sin(dLat / 2) ** 2 +
				Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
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
		// 	properties = await PropertyModel.find(query)
		// 		.populate({
		// 			path: "created_by",
		// 			select: "email role first_name last_name phone company_details profile_image"
		// 		})
		// 		.populate({
		// 			path: "property_details.basic.property_type_id",
		// 			select: "name description"
		// 		})
		// 		.sort(sortOption)
		// 		.skip((page - 1) * limit)
		// 		.limit(limit)
		// 		.lean();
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
		// 5. RESPONSE
		// ===============================
		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Property listings fetched successfully",
			result: propertiesWithStatus,
			pagination: {
				current_page: page,
				page_size: limit,
				total_records: totalRecords,
				total_pages: Math.ceil(totalRecords / limit),
				has_next_page: page < Math.ceil(totalRecords / limit),
				has_previous_page: page > 1,
			},
		});

	} catch (error: any) {
		console.error(" Error in explorerPropertyList:", error);

		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: "Property fetch unsuccessful!",
		});
	}
};
// **********************************************************************************************************
export const searchPropertyList = async (req: Request, res: Response): Promise<any> => {

}
// ***********************************************************************************************************

export const addProperty = async (req: Request, res: Response): Promise<any> => {
	const propertyId = req.body.property_object_id; // Support ID from params or body
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	try {
		const {
			property_details: {
				basic,
				rent_details,
				features,
				interior,
				outdoor,
				additional_information,
				amenities_features,
				nearby_amenities
			},
			property_owner,
			// property_no,
			is_complete,
			is_active
		} = req.body;
		let savedProperty;
		if (propertyId) {
			// console.log("Updating property with ID:", propertyId);
			// console.log("Request body ---id:", req.body);
			// Update mode: Find by ID and update with provided data (partial update)
			const updateData: any = {};
			if (property_owner !== undefined) updateData.property_owner = property_owner;
			if (basic !== undefined) updateData['property_details.basic'] = basic;
			if (rent_details !== undefined) updateData['property_details.rent_details'] = rent_details;
			if (features !== undefined) updateData['property_details.features'] = features;
			if (interior !== undefined) updateData['property_details.interior'] = interior;
			if (outdoor !== undefined) updateData['property_details.outdoor'] = outdoor;
			if (amenities_features !== undefined) updateData['property_details.amenities_features'] = amenities_features;
			if (nearby_amenities !== undefined) updateData['property_details.nearby_amenities'] = nearby_amenities;
			if (additional_information !== undefined) updateData['property_details.additional_information'] = additional_information;
			if (is_complete !== undefined) updateData.is_complete = is_complete;
			if (is_active !== undefined) updateData.is_active = is_active;

			// If no update data provided, return error or early response
			if (Object.keys(updateData).length === 0) {
				return res.status(400).json({
					success: false,
					message: 'No update data provided'
				});
			}

			savedProperty = await PropertyModel.findByIdAndUpdate(
				propertyId,
				updateData,
				{ new: true, runValidators: true }
			);

			if (!savedProperty) {
				return res.status(404).json({
					success: false,
					message: 'Property not found'
				});
			}

			return res.status(200).json({
				success: true,
				message: 'Property updated successfully',
				data: savedProperty
			});

		} else {
			// MongoDB automatically generates a unique property id with a digit length of 4 to 6 characters
			const propertyId = await generateShortId(6);
			// Create mode
			const propertyData = {
				property_id: propertyId,
				property_owner: property_owner || {},
				property_details: {
					basic: basic || {},
					rent_details: rent_details || {},
					features: features || {},
					interior: interior || {},
					outdoor: outdoor || {},
					additional_information: additional_information || {},
					amenities_features: amenities_features || [],
					nearby_amenities: nearby_amenities || []
				},
				is_complete: is_complete || false,
				is_active: is_active !== undefined ? is_active : true,
				created_by: userDetails?._id
			};
			const property = new PropertyModel(propertyData);
			savedProperty = await property.save();
			const data = {
				member_id: userDetails?._id,
				title: "New Property",
				message: "New Property{" + savedProperty.property_details.basic.property_name + "}",
				receiver_id: "",
				creater_role: userDetails?.role,
				sender_role: "",
			}
			const result = await notification(data);
			return res.status(201).json({
				success: true,
				message: 'Property created successfully',
				data: savedProperty
			});
		}
	} catch (error) {
		console.error("Error in addProperty:", error);
		return res.status(500).json({
			success: false,
			message: 'An error occurred while processing the property',
			error: error instanceof Error ? error.message : String(error)
		});
	}
};

export const propertyDocumentUpdate = async (req: Request, res: Response): Promise<any> => {
	const propertyId = req.body.property_object_id; // Support ID from params or body
	console.log("propertyId", propertyId);

	// console.log("req.files &&  in req.files", req.files)
	const uploadedImagesPromises = (req.files && "images" in req.files)
		? (req.files.images as Express.Multer.File[]).map(async (file) => {
			const fileName = file.originalname;
			const fileBuffer = file.buffer;
			const fileType = fileName.split('.').pop()?.toLowerCase();

			if (!fileType || !["jpg", "jpeg", "png", "gif"].includes(fileType)) {
				throw new Error(`Invalid image file type. Only JPG, JPEG, PNG, GIF are allowed. File name: ${fileName}`);
			}
			// console.log("fileName, fileBuffer::", fileName, fileBuffer);

			const imageUrl = await uploadImageToS3Service("property/images", file);
			// console.log("imageUr::l", imageUrl);

			if (imageUrl !== null) {
				return { url: imageUrl, name: fileName };
			}
		})
		: [];

	const uploadedVideosPromises = (req.files && "videos" in req.files)
		? (req.files.videos as Express.Multer.File[]).map(async (file) => {
			const fileName = file.originalname;
			const fileBuffer = file.buffer;
			const fileType = fileName.split('.').pop()?.toLowerCase();

			if (!fileType || !["mp4", "mov", "avi"].includes(fileType)) {
				throw new Error(`Invalid video file type. Only MP4, MOV, AVI are allowed. File name: ${fileName}`);
			}
			const videoUrl = await uploadImageToS3Service("property/videos", file);
			// console.log("videoUrl::l", videoUrl);

			if (videoUrl !== null) {
				return { url: videoUrl, name: fileName };
			}
		})
		: [];

	const uploadedFloorPlansPromises = (req.files && "floor_plans" in req.files)
		? (req.files.floor_plans as Express.Multer.File[]).map(async (file) => {
			const fileName = file.originalname;
			const fileBuffer = file.buffer;
			const fileType = fileName.split('.').pop()?.toLowerCase();

			if (!fileType || !["pdf", "jpg", "jpeg", "png"].includes(fileType)) {
				throw new Error(`Invalid floor plan file type. Only PDF, JPG, JPEG, PNG are allowed. File name: ${fileName}`);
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
		uploadedFloorPlansPromises.length ? Promise.all(uploadedFloorPlansPromises) : Promise.resolve([]),
	]);

	const savedProperty = await PropertyModel.findByIdAndUpdate(
		propertyId,
		{
			$push: {
				'property_details.documents.images': { $each: uploadedImages },
				'property_details.documents.videos': { $each: uploadedVideos },
				'property_details.documents.floor_plans': { $each: uploadedFloorPlans }
			}
		},
		{ new: true, runValidators: true }
	);
	if (!savedProperty) {
		return res.status(404).json({
			success: false,
			message: 'Property not found'
		});
	}
	return res.status(200).json({
		success: true,
		message: 'Property updated successfully',
		data: savedProperty
	});
}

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
		const baseQuery = await PropertyModel.find({ created_by: userDetails?._id })
			.populate({ path: 'created_by' })
			.populate({ 'path': 'property_details.basic.property_type_id' })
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
			message: 'Properties fetched successfully',
			result: result.data,
			pagination: {
				totalItems: result.totalItems,
				totalPages: result.totalPages,
				currentPage: result.currentPage,
				limit,
			},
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
				path: 'property_details.basic.property_type_id',
			})
			.populate({
				path: 'created_by',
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

		// Add request status to property object
		const propertyWithRequestStatus = {
			...property,
			is_send_request: userRequest && userRequest.length > 0,
			is_wishlist: userWishlist && userWishlist.length > 0,
			send_request_status: userRequest && userRequest.length > 0
				? userRequest[0].status
				: null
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


export const updateProperty = async (req: Request, res: Response): Promise<any> => {
	// Logic for updating a Property
	const updatedProperty = await PropertyModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
	res.status(200).json(updatedProperty);
};

export const deleteProperty = async (req: Request, res: Response): Promise<any> => {
	// Logic for deleting a Property
	const DeletedData = await PropertyModel.findByIdAndDelete(req.params.id);
	res.status(200).json({
		message: MESSAGE.custom("Property deleted successfully!"),
		data: DeletedData
	});
};

export const setRentalAvailability = async (req: Request, res: Response): Promise<any> => {
	const userDetails = await getDetailsByEmail(req.user.email);
	console.log("userDetails", userDetails);

	const fetchProperty = await PropertyModel.findById(req.params.id);
	if (!fetchProperty) {
		return res.status(404).json({
			success: false,
			message: 'Property not found'
		});
	}

	console.log("fetchProperty", fetchProperty?.property_details?.basic?.is_available_for_rent);

	const is_available_for_rent = fetchProperty?.property_details?.basic?.is_available_for_rent === true ? false : true
	const updatedProperty = await PropertyModel.findByIdAndUpdate(req.params.id, {
		$set: {
			'property_details.basic.is_available_for_rent': is_available_for_rent
		}
	});
	const data = {
		member_id: userDetails?._id,
		title: "Property Availability",
		message: "Availability Property{" + fetchProperty.property_details.basic.property_name + "-" + fetchProperty.property_id + "}",
		receiver_id: "",
		creater_role: userDetails?.role,
		sender_role: "",
	}
	const result = await notification(data);
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: updatedProperty
	});
}
// ********************************************************************************************
export const acceptRejectpropertyRequest = async (req: Request, res: Response): Promise<any> => {
	const { request_property_id,
		status,
		discription } = req.body
	const propertyStatus = status.toUpperCase() === PROPERTY_STATUS.approved ? PROPERTY_STATUS.approved : (status.toUpperCase() === PROPERTY_STATUS.rejected ? PROPERTY_STATUS.rejected : PROPERTY_STATUS.pending);

	const isRequestProperty = await RequestPropertyModel.findByIdAndUpdate(request_property_id, { status: propertyStatus, discription: discription }, { new: true }).lean().exec();

	return res.status(StatusCodes.OK).json({
		message: isRequestProperty == null ? MESSAGE.get.empty : MESSAGE.get.succ,
		result: isRequestProperty || {}
	});
}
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
				message: 'Property not found'
			});
		}
		const existingPropertyRequest = await RequestPropertyModel.findOne({ property_object_id: propertyId, requested_by: userDetails?._id });
		const propertyRequest = existingPropertyRequest ? existingPropertyRequest : await RequestPropertyModel.create({ property_object_id: propertyId, requested_by: userDetails?._id });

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
}

export const propertyRequestList = async (req: Request, res: Response): Promise<any> => {
	const { page, limit } = req.params;
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);

	try {
		const propertyRequest = RequestPropertyModel.find({ requested_by: userDetails?._id }).populate({ path: "property_object_id" }).populate({ path: "requested_by" }).sort({ createdAt: -1 }).lean();

		const result = await paginateQuery(propertyRequest as any, { page: parseInt(page), limit: parseInt(limit) });

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: result.data,
			pagination: {
				totalItems: result.totalItems,
				totalPages: result.totalPages,
				currentPage: result.currentPage,
				limit,
			},
		});
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Property type fetch unsuccessful!"),
			error
		});
	}
}

export const propertyRequestDetails = async (req: Request, res: Response): Promise<any> => {
	const propertyRequestId = req.params.id; // Support ID from params or body
	try {
		const propertyRequest = await RequestPropertyModel.findById(propertyRequestId).populate({ path: "property_object_id" }).populate({ path: "requested_by" }).lean();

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
}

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
}

// *******************************************************************************************
export const propertyRecivedRequest = async (req: Request, res: Response): Promise<any> => {
	const { page, limit } = req.params;
	const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);

	const fetchAllRequest = await RequestPropertyModel.aggregate([
		{
			$lookup: {
				from: 'properties',
				localField: 'property_object_id',
				foreignField: '_id',
				as: 'property_object'
			}
		},
		{
			$unwind: '$property_object'
		},
		{
			$match: {
				'property_object.created_by': userDetails?._id  // Now this works!
			}
		},
		{
			$sort: { createdAt: -1 }
		},
		{
			$project: {
				requested_by: 1,
				createdAt: 1,
				property_object_id: { $ifNull: ['$property_object', '$property_object_id'] }
			}
		}
	]);

	const result = await advancedFilterPaginate(fetchAllRequest as any, { page: parseInt(page), limit: parseInt(limit) });
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: result.data,
		pagination: {
			totalItems: result.totalItems,
			totalPages: result.totalPages,
			currentPage: result.currentPage,
			limit,
		},
	});
}

export const propertyWiseRecivedRequest = async (req: Request, res: Response): Promise<any> => {
	const { pid, page, limit } = req.params;
	// const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	console.log(pid);
	let property_object_id = pid;
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	if (!userDetails || !userDetails._id) {
		return res.status(StatusCodes.UNAUTHORIZED).json({
			message: 'Unauthorized: user not found'
		});
	}

	// 2) Validate ObjectIds
	if (!mongoose.Types.ObjectId.isValid(property_object_id)) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: 'Invalid property_object_id'
		});
	}
	const propertyId = new mongoose.Types.ObjectId(property_object_id);

	const userId =
		typeof userDetails._id === 'string'
			? new mongoose.Types.ObjectId(userDetails._id)
			: userDetails._id;

	const fetchAllRequest = await RequestPropertyModel.aggregate([
		// 1) Join properties
		{ $lookup: { from: 'properties', localField: 'property_object_id', foreignField: '_id', as: 'property_object' } },
		// 2) Unwind properties (drop if not found)
		{ $unwind: { path: '$property_object', preserveNullAndEmptyArrays: false } },
		// 3) Filter by property id + created_by
		{
			$match: {
				'property_object._id': new mongoose.Types.ObjectId(property_object_id),
				'property_object.created_by': userId
			}
		},
		// 4) Lookup members (trim payload)
		{
			$lookup: {
				from: 'members',
				let: { requesterId: '$requested_by' },
				pipeline: [
					{ $match: { $expr: { $eq: ['$_id', '$$requesterId'] } } },
				],
				as: 'requested_by'
			}
		},
		// 5) Unwind requester (keep if not found)
		{ $unwind: { path: '$requested_by', preserveNullAndEmptyArrays: true } },
		// 6) Sort BEFORE project (so createdAt exists)
		{ $sort: { createdAt: -1, _id: -1 } },
		// 7) Project output (include createdAt because you return it)
		{
			$project: {
				_id: 1,
				status: 1,
				notes: 1,
				createdAt: 1,
				property: '$property_object',
				requester: '$requested_by'
			}
		}
	]);

	console.log("fetchAllRequest", fetchAllRequest);
	const result = await advancedFilterPaginate(fetchAllRequest as any, { page: parseInt(page), limit: parseInt(limit) });

	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		// result: fetchAllRequest,
		result: result.data,
		pagination: {
			totalItems: result.totalItems,
			totalPages: result.totalPages,
			currentPage: result.currentPage,
			limit,
		}
	});
}

export const propertyRecivedRequestDetails = async (req: Request, res: Response): Promise<any> => {
	const propertyRequestId = req.params.id; // Support ID from params or body
	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	try {
		const propertyRequest = await RequestPropertyModel.findById(propertyRequestId, { "property_object_id.created_by": userDetails?._id }).populate({ path: "property_object_id" }).populate({ path: "requested_by" }).lean();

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
}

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
}

export const removeWishlistProperty = async (req: Request, res: Response): Promise<any> => {
	const propertyId = req.params.id; // Support ID from params or body

	const userDetails = await findEmailToUserDetails(req.user.email, req.user.role);
	if (!userDetails) {
		// Handle the case where userDetails is null
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.error,
			error: 'User details not found'
		});
	}
	try {
		const wishlist = await WishlistPropertyModel.findOneAndDelete({ property_object_id: propertyId, user_object_id: new mongoose.Types.ObjectId(userDetails?._id) });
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
}

export const listWishlistProperty = async (req: Request, res: Response): Promise<any> => {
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
					from: "properties",
					localField: "property_object_id",
					foreignField: "_id",
					as: "property_data"
				}
			},
			{ $unwind: "$property_data" },

			...(propertyTypeId && propertyTypeId !== "null" && propertyTypeId !== "undefined"
				? [
					{
						$match: {
							"property_data.property_details.basic.property_type_id":
								new mongoose.Types.ObjectId(propertyTypeId)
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
				const typeId = item.property_data?.property_details?.basic?.property_type_id;

				let totalAvailable = 0;
				if (typeId) {
					totalAvailable = await PropertyModel.countDocuments({
						"property_details.basic.property_type_id": typeId,
						is_active: true
					});
				}

				return {
					_id: item._id,
					property_details: item.property_data,

					// ✅ FIX (choose one):
					// count: totalItems,       // Option A: total wishlist items
					count: totalAvailable,     // Option B: active properties by type

					// Optional extra field if you want both:
					// totalWishlisted: totalItems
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
			const types = data.split(',');

			for (let type of types) {
				const trimmedType = type.trim();
				const propertyList = await PropertMasterModel.find({ type: trimmedType }).lean();
				result[trimmedType] = propertyList;
			}
		} else {
			const allProperties = await PropertMasterModel.find().lean();

			// Simple grouping by type without additional metadata
			allProperties.forEach(property => {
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

		const existingSlugs = new Set<string>(
			(existingDoc?.data ?? []).map((d: any) => d.slug)
		);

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

	}
	catch (err) {
		console.error("propertyMasterCreate error:", err);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			message: "Internal server error"
		});
	}

}

export const propertyMasterDelete = async (req: Request, res: Response): Promise<any> => {
	const { type, slug } = req.params;
	try {
		const isDeleted = await PropertMasterModel.findOneAndUpdate({ type }, { $pull: { data: { slug } } }, { new: true })
		return res.status(StatusCodes.OK).json({
			message: MESSAGE.delete.succ,
			result: isDeleted
		})
	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.delete.fail,
			error: error
		});
	}

}
// ****************************CMS************************************************************************

export const listfeaturedProperty = async (req: Request, res: Response): Promise<any> => {
	try {
		const faqList = await PropertyModel.find({ is_cms_featured: true })
			.populate({ path: 'created_by' })
			.populate({ 'path': 'property_details.basic.property_type_id' })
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
	console.log("property_id", property_id);
	try {
		const propertiesFind = await PropertyModel.find({ is_cms_featured: true });
		const updateFlaseResult = await PropertyModel.updateMany({ _id: { $in: propertiesFind } }, { $set: { is_cms_featured: false } });
		const updateResult = await PropertyModel.updateMany({ _id: { $in: property_id } }, { $set: { is_cms_featured: true } }).lean();

		return res.status(StatusCodes.OK).json({
			message: MESSAGE.get.succ,
			result: updateResult
		});

	} catch (error) {
		return res.status(StatusCodes.BAD_REQUEST).json({
			message: MESSAGE.custom("Property type fetch unsuccessful!"),
			error
		});
	}
};

// *****************************************************************************************

// import mongoose from "mongoose";

// async function getProperties({
// 	query,
// 	page,
// 	limit,
// 	lat,
// 	lng,
// 	userLat,
// 	userLng,
// 	userDetails
// }: {
// 	query: any;
// 	page: number;
// 	limit: number;
// 	lat?: number | string;
// 	lng?: number | string;
// 	userLat?: number;
// 	userLng?: number;
// 	userDetails?: any;
// }) {
// 	let properties: any[] = [];
// 	let totalRecords = 0;

// 	const skip = (page - 1) * limit;
// 	const hasLocationSearch = lat && lng;

// 	if (!hasLocationSearch) {
// 		// Normal pagination in DB
// 		const [docs, count] = await Promise.all([
// 			PropertyModel.find(query)
// 				.populate({
// 					path: "created_by",
// 					select: "email role first_name last_name phone company_details profile_image"
// 				})
// 				.populate({
// 					path: "property_details.basic.property_type_id",
// 					select: "name description"
// 				})
// 				.skip(skip)
// 				.limit(limit)
// 				.lean(),
// 			PropertyModel.countDocuments(query)
// 		]);

// 		properties = docs;
// 		totalRecords = count;
// 	} else {
// 		// Fallback if coordinates are NOT stored in geo-indexed format
// 		// Still fetch all, calculate distance, then paginate
// 		// But keep this only if you cannot move to $geoNear yet
// 		const allProperties = await PropertyModel.find(query)
// 			.populate({
// 				path: "created_by",
// 				select: "email role first_name last_name phone company_details profile_image"
// 			})
// 			.populate({
// 				path: "property_details.basic.property_type_id",
// 				select: "name description"
// 			})
// 			.lean();

// 		const withDistance = allProperties.map((p: any) => {
// 			const propLat = Number(p?.property_details?.basic?.latitude);
// 			const propLng = Number(p?.property_details?.basic?.longitude);

// 			const distance =
// 				Number.isFinite(propLat) && Number.isFinite(propLng) && userLat != null && userLng != null
// 					? haversineDistance(userLat, userLng, propLat, propLng)
// 					: Infinity;

// 			return {
// 				...p,
// 				distance_km: Number.isFinite(distance) ? Number(distance.toFixed(2)) : null
// 			};
// 		});

// 		withDistance.sort(
// 			(a: any, b: any) => (a.distance_km ?? Number.MAX_SAFE_INTEGER) - (b.distance_km ?? Number.MAX_SAFE_INTEGER)
// 		);

// 		totalRecords = withDistance.length;
// 		properties = withDistance.slice(skip, skip + limit);
// 	}

// 	// Batch wishlist/request status lookup
// 	if (userDetails && properties.length > 0) {
// 		const propertyIds = properties.map((item: any) => item._id);

// 		const [wishlistDocs, requestDocs] = await Promise.all([
// 			WishlistModel.find({
// 				user_id: userDetails._id,
// 				property_id: { $in: propertyIds }
// 			})
// 				.select("property_id")
// 				.lean(),
// 			RequestPropertyModel.find({
// 				user_id: userDetails._id,
// 				property_id: { $in: propertyIds }
// 			})
// 				.select("property_id status")
// 				.lean()
// 		]);

// 		const wishlistSet = new Set(
// 			wishlistDocs.map((item: any) => item.property_id.toString())
// 		);

// 		const requestMap = new Map(
// 			requestDocs.map((item: any) => [
// 				item.property_id.toString(),
// 				item.status
// 			])
// 		);

// 		properties = properties.map((item: any) => {
// 			const propertyId = item._id.toString();
// 			const requestStatus = requestMap.get(propertyId);

// 			return {
// 				...item,
// 				is_send_request: requestMap.has(propertyId),
// 				send_request_status: requestStatus ?? null,
// 				is_wishlist: wishlistSet.has(propertyId)
// 			};
// 		});
// 	}

// 	return {
// 		properties,
// 		totalRecords,
// 		currentPage: page,
// 		totalPages: Math.ceil(totalRecords / limit)
// 	};
// }


// *******************************************************************************
// async function getProperties({
// 	query,
// 	page,
// 	limit,
// 	userLat,
// 	userLng,
// 	userDetails
// }: {
// 	query: any;
// 	page: number;
// 	limit: number;
// 	userLat?: number;
// 	userLng?: number;
// 	userDetails?: any;
// }) {
// 	const skip = (page - 1) * limit;
// 	const hasLocationSearch = userLat != null && userLng != null;

// 	let properties: any[] = [];
// 	let totalRecords = 0;

// 	if (hasLocationSearch) {
// 		const [countResult, docs] = await Promise.all([
// 			PropertyModel.aggregate([
// 				{
// 					$geoNear: {
// 						near: {
// 							type: "Point",
// 							coordinates: [userLng!, userLat!]
// 						},
// 						distanceField: "distance_m",
// 						spherical: true,
// 						query
// 					}
// 				},
// 				{ $count: "total" }
// 			]),
// 			PropertyModel.aggregate([
// 				{
// 					$geoNear: {
// 						near: {
// 							type: "Point",
// 							coordinates: [userLng!, userLat!]
// 						},
// 						distanceField: "distance_m",
// 						spherical: true,
// 						query
// 					}
// 				},
// 				{
// 					$addFields: {
// 						distance_km: {
// 							$round: [{ $divide: ["$distance_m", 1000] }, 2]
// 						}
// 					}
// 				},
// 				{ $skip: skip },
// 				{ $limit: limit },
// 				{
// 					$lookup: {
// 						from: "users",
// 						localField: "created_by",
// 						foreignField: "_id",
// 						as: "created_by"
// 					}
// 				},
// 				{
// 					$unwind: {
// 						path: "$created_by",
// 						preserveNullAndEmptyArrays: true
// 					}
// 				},
// 				{
// 					$lookup: {
// 						from: "propertytypes",
// 						localField: "property_details.basic.property_type_id",
// 						foreignField: "_id",
// 						as: "property_type"
// 					}
// 				}
// 			])
// 		]);

// 		properties = docs;
// 		totalRecords = countResult[0]?.total || 0;
// 	} else {
// 		const [docs, count] = await Promise.all([
// 			PropertyModel.find(query)
// 				.populate({
// 					path: "created_by",
// 					select: "email role first_name last_name phone company_details profile_image"
// 				})
// 				.populate({
// 					path: "property_details.basic.property_type_id",
// 					select: "name description"
// 				})
// 				.skip(skip)
// 				.limit(limit)
// 				.lean(),
// 			PropertyModel.countDocuments(query)
// 		]);

// 		properties = docs;
// 		totalRecords = count;
// 	}

// 	if (userDetails && properties.length) {
// 		const propertyIds = properties.map((p) => p._id);

// 		const [wishlistDocs, requestDocs] = await Promise.all([
// 			WishlistModel.find({
// 				user_id: userDetails._id,
// 				property_id: { $in: propertyIds }
// 			})
// 				.select("property_id")
// 				.lean(),
// 			RequestPropertyModel.find({
// 				user_id: userDetails._id,
// 				property_id: { $in: propertyIds }
// 			})
// 				.select("property_id status")
// 				.lean()
// 		]);

// 		const wishlistSet = new Set(wishlistDocs.map((x) => x.property_id.toString()));
// 		const requestMap = new Map(
// 			requestDocs.map((x) => [x.property_id.toString(), x.status])
// 		);

// 		properties = properties.map((item) => {
// 			const id = item._id.toString();
// 			return {
// 				...item,
// 				is_send_request: requestMap.has(id),
// 				send_request_status: requestMap.get(id) ?? null,
// 				is_wishlist: wishlistSet.has(id)
// 			};
// 		});
// 	}

// 	return {
// 		properties,
// 		totalRecords,
// 		currentPage: page,
// 		totalPages: Math.ceil(totalRecords / limit)
// 	};
// }
