import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../constants/message";
import { getDetailsByEmail } from "../../../../services/common/commonFunction.service";
import UserPreferenceModel from "../../../../model/models/usersManagmentModel/userPreference.model";

/**
 * Save or update user preferences (e.g. from the frontend preference modal).
 * Supports both camelCase and snake_case payload fields so frontend calls are flexible.
 */
export const saveUserPreference = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = req.user?.email ? await getDetailsByEmail(req.user.email) : null;
		if (!userDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				success: false,
				message: MESSAGE.custom("Authentication required to save preferences")
			});
		}

		const body = req.body || {};

		// Extract fields supporting both camelCase and snake_case
		const rawSuburbs = Array.isArray(body.suburbs) ? body.suburbs : (Array.isArray(body.preferredSuburbs) ? body.preferredSuburbs : []);
		const suburb = body.suburb ?? body.preferredSuburb ?? body.preferred_suburb ?? (rawSuburbs.length > 0 ? rawSuburbs[0] : null);
		const suburbs = rawSuburbs.length > 0 ? rawSuburbs : (suburb ? [String(suburb).trim()] : []);
		const state = body.state ?? null;
		const postcode = body.postcode ?? body.pincode ?? null;
		const lat = body.lat !== undefined ? Number(body.lat) : (body.latitude !== undefined ? Number(body.latitude) : null);
		const lng = body.lng !== undefined ? Number(body.lng) : (body.longitude !== undefined ? Number(body.longitude) : null);
		const maxRadiusKm = Number(body.maxRadiusKm ?? body.max_radius_km ?? body.radius ?? 10);

		const minBudget = body.minBudget !== undefined && body.minBudget !== "" && body.minBudget !== null
			? Number(body.minBudget)
			: (body.min_budget !== undefined && body.min_budget !== "" && body.min_budget !== null ? Number(body.min_budget) : null);
		const maxBudget = body.maxBudget !== undefined && body.maxBudget !== "" && body.maxBudget !== null
			? Number(body.maxBudget)
			: (body.max_budget !== undefined && body.max_budget !== "" && body.max_budget !== null ? Number(body.max_budget) : null);
		const weeklyBudget = Number(body.weeklyBudget ?? body.weekly_budget ?? maxBudget ?? minBudget ?? body.budget ?? 0);
		const isBudgetFlexible = Boolean(body.isBudgetFlexible ?? body.is_budget_flexible ?? false);

		const bedrooms = Number(body.bedrooms ?? body.no_of_bedrooms ?? 0);
		const bathrooms = Number(body.bathrooms ?? body.no_of_bathrooms ?? 0);

		const rawPropertyTypes = Array.isArray(body.propertyTypes) ? body.propertyTypes : (Array.isArray(body.property_types) ? body.property_types : []);
		const propertyType = body.propertyType ?? body.property_type ?? (rawPropertyTypes.length > 0 ? rawPropertyTypes[0] : null);
		const propertyTypes = rawPropertyTypes.length > 0 ? rawPropertyTypes : (propertyType ? [String(propertyType).trim()] : []);
		const propertyTypeId = body.propertyTypeId ?? body.property_type_id ?? null;

		const isHavingPets = Boolean(body.isHavingPets ?? body.is_having_pets ?? body.pets ?? false);
		const petTypes = Array.isArray(body.petTypes ?? body.pet_types) ? (body.petTypes ?? body.pet_types) : [];

		const parking = Boolean(body.parking ?? body.is_parking ?? body.garages > 0);
		const parkingSpaces = body.parkingSpaces ?? body.parking_spaces ?? body.garages ?? null;

		const moveInTiming = body.moveInTiming ?? body.move_in_timing ?? body.earliestDate ?? body.earliest_date ?? null;
		const moveInLatest = body.moveInLatest ?? body.move_in_latest ?? body.latestDate ?? body.latest_date ?? null;

		// Accessibility
		const accessibilityRaw = body.accessibility || {};
		const essentialFeatures = Array.isArray(accessibilityRaw.essentialFeatures ?? accessibilityRaw.essential_features)
			? (accessibilityRaw.essentialFeatures ?? accessibilityRaw.essential_features)
			: (Array.isArray(body.essentialAccessibility) ? body.essentialAccessibility : []);
		const preferredFeatures = Array.isArray(accessibilityRaw.preferredFeatures ?? accessibilityRaw.preferred_features)
			? (accessibilityRaw.preferredFeatures ?? accessibilityRaw.preferred_features)
			: (Array.isArray(body.preferredAccessibility) ? body.preferredAccessibility : []);

		// Amenities
		const amenities = Array.isArray(body.amenities)
			? body.amenities
			: (Array.isArray(body.preferredAmenities) ? body.preferredAmenities : []);

		if (!suburb) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				success: false,
				message: MESSAGE.custom("Preferred suburb is required")
			});
		}

		const updatePayload: Record<string, any> = {
			user_id: userDetails._id,
			suburb: String(suburb).trim(),
			suburbs: suburbs,
			state: state ? String(state).trim() : null,
			postcode: postcode ? String(postcode).trim() : null,
			lat: !isNaN(lat!) && lat !== null ? lat : null,
			lng: !isNaN(lng!) && lng !== null ? lng : null,
			max_radius_km: maxRadiusKm > 0 ? maxRadiusKm : 10,
			weekly_budget: weeklyBudget,
			min_budget: minBudget,
			max_budget: maxBudget,
			is_budget_flexible: isBudgetFlexible,
			bedrooms: bedrooms,
			bathrooms: bathrooms,
			property_type: propertyType ? String(propertyType).trim() : null,
			property_types: propertyTypes,
			property_type_id: propertyTypeId || null,
			is_having_pets: isHavingPets,
			pet_types: petTypes,
			parking: parking,
			parking_spaces: parkingSpaces !== null ? Number(parkingSpaces) : null,
			move_in_timing: moveInTiming ? new Date(moveInTiming) : null,
			move_in_latest: moveInLatest ? new Date(moveInLatest) : null,
			accessibility: {
				essential_features: essentialFeatures,
				preferred_features: preferredFeatures
			},
			amenities: amenities,
			is_active: true
		};

		const preference = await UserPreferenceModel.findOneAndUpdate(
			{ user_id: userDetails._id },
			{ $set: updatePayload },
			{ new: true, upsert: true, setDefaultsOnInsert: true }
		).lean();

		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Preferences saved successfully",
			result: preference
		});
	} catch (error: any) {
		console.error("Error in saveUserPreference:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: "Failed to save user preference",
			error: error.message
		});
	}
};

/**
 * Get current logged-in user's saved preferences.
 */
export const getUserPreference = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = req.user?.email ? await getDetailsByEmail(req.user.email) : null;
		if (!userDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				success: false,
				message: MESSAGE.custom("Authentication required")
			});
		}

		const preference = await UserPreferenceModel.findOne({
			user_id: userDetails._id,
			is_active: true
		}).lean();

		const formattedPreference = preference
			? {
					...preference,
					suburbs: preference.suburbs && preference.suburbs.length > 0
						? preference.suburbs
						: (preference.suburb ? [preference.suburb] : []),
					property_types: preference.property_types && preference.property_types.length > 0
						? preference.property_types
						: (preference.property_type ? [preference.property_type] : []),
					min_budget: preference.min_budget !== undefined && preference.min_budget !== null
						? preference.min_budget
						: (preference.weekly_budget ?? null),
					max_budget: preference.max_budget !== undefined && preference.max_budget !== null
						? preference.max_budget
						: (preference.weekly_budget ?? null)
				}
			: null;

		return res.status(StatusCodes.OK).json({
			success: true,
			message: preference ? "Preferences fetched successfully" : "No preferences found",
			result: formattedPreference ?? null,
			has_preference: !!preference
		});
	} catch (error: any) {
		console.error("Error in getUserPreference:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: "Failed to fetch user preference",
			error: error.message
		});
	}
};

/**
 * Remove or deactivate user preferences.
 */
export const deleteUserPreference = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = req.user?.email ? await getDetailsByEmail(req.user.email) : null;
		if (!userDetails?._id) {
			return res.status(StatusCodes.UNAUTHORIZED).json({
				success: false,
				message: MESSAGE.custom("Authentication required")
			});
		}

		await UserPreferenceModel.findOneAndUpdate(
			{ user_id: userDetails._id },
			{ $set: { is_active: false } }
		);

		return res.status(StatusCodes.OK).json({
			success: true,
			message: "Preferences removed successfully"
		});
	} catch (error: any) {
		console.error("Error in deleteUserPreference:", error);
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			success: false,
			message: "Failed to delete user preference",
			error: error.message
		});
	}
};
