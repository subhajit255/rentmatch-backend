import { ObjectId, Types } from "mongoose";
import PropertyModel from "../model/models/propertyModel/Property.model";
import WishlistPropertyModel from "../model/models/propertyModel/WishlistPropertyModel.model";
import RequestPropertyPostModel from "../model/models/propertyModel/propertyPostModel/requestPropertyPost.model";
import RequestPropertyModel from "../model/models/propertyModel/requestProperty.model";
import MemberSubscriptionModel from "../model/models/usersManagmentModel/memberSubscription.model";
import UserPreferenceModel from "../model/models/usersManagmentModel/userPreference.model";
import PropatyPostModel from "../model/models/propertyModel/propertyPostModel/propatyPost.model";
import { log } from "util";
import { IProperty } from "../@types/interfaces/propertySchema.interface";
import { PATES_STATUS } from "../constants/status/status";

export const findWishlistProperty = async (propertyId: any, userDetails: any): Promise<any> => {
	const filter = {
		property_object_id: propertyId as any,
		user_object_id: userDetails._id
	};
	console.log("filter", filter);

	// Once WishlistPropertyModel is available:
	const wishlist = await WishlistPropertyModel.find(filter).lean();
	return wishlist;
};

export const findRequestProperty = async (propertyId: string, userDetails: any): Promise<any> => {
	const filter = {
		property_object_id: propertyId as any,
		requested_by: userDetails._id as any
	};
	// Once WishlistPropertyModel is available:
	const requestPrperty = await RequestPropertyModel.find(filter).lean();
	return requestPrperty;
};

export const findRequestPropertyPost = async (propertyId: string, requestedBy?: string): Promise<any> => {
	const filter: Record<string, any> = {
		property_post_object_id: propertyId as any
	};
	if (requestedBy) filter.requested_by = requestedBy;
	// Once WishlistPropertyModel is available:
	const requestPrperty = await RequestPropertyPostModel.find(filter).lean();
	return requestPrperty;
};

export const normalizeAmenities = (field: any) => {
	if (!field) return [];

	// Case 1: Array with single comma-separated string (common legacy format)
	if (Array.isArray(field) && field.length === 1 && typeof field[0] === "string" && field[0].includes(",")) {
		return field[0]
			.split(",")
			.map((s) => s.trim())
			.filter(Boolean);
	}

	// Case 2: Array of strings (ideal format)
	if (Array.isArray(field)) {
		return field.filter((item) => typeof item === "string" && item.trim()).map((item) => item.trim());
	}

	// Case 3: Raw comma-separated string
	if (typeof field === "string") {
		return field
			.split(",")
			.map((s) => s.trim())
			.filter(Boolean);
	}

	return [];
};

export const checkUserSubscription = async (user_id: ObjectId): Promise<any> => {
	console.log("user_id", user_id);
	const fetchUser = await MemberSubscriptionModel.findOne({ member_id: user_id })
		.populate({
			path: "subscription_id",
			model: "subscriptions",
			select: "_id name price duration"
		})
		.lean();

	return fetchUser;
};

// ─────────────────────────────────────────────────────────────────────────────
// Matching Algorithm v1 — Weighted score (total 100 pts)
//
// Criterion        Weight  Rule
// ─────────────────────────────────────────────────────────────────────────────
// Location            20   Exact suburb = full. Scaled by distance within
//                          radius. Zero outside allowed area.
// Weekly budget       20   Full when rent ≤ budget. 10% taper above budget.
// Bedrooms            12   Full when property beds ≥ required. Excess > +2
//                          is not rewarded.
// Move-in timing      10   Overlap between available_from and tenant window.
// Accessibility       10   Essential features hard-filter; preferred add pts.
// Bathrooms            8   Full when property baths ≥ required.
// Property type        8   Exact match or explicitly acceptable alternative.
// Pets                 7   Pet policy must be compatible with the household.
// Parking              5   Essential parking is a hard filter; otherwise
//                          weighted.
// ─────────────────────────────────────────────────────────────────────────────

// ── Types ────────────────────────────────────────────────────────────────────

export interface TenantPreferences {
	/** Preferred suburb name (case-insensitive match) */
	suburb: string;
	/** List of preferred suburb names */
	suburbs?: string[];
	/** Tenant location latitude */
	lat: number;
	/** Tenant location longitude */
	lng: number;
	/** Maximum acceptable weekly rent in AUD */
	weeklyBudget: number;
	/** Minimum budget in AUD */
	minBudget?: number;
	/** Maximum budget in AUD */
	maxBudget?: number;
	/** Minimum number of bedrooms required */
	bedrooms: number;
	/** Minimum number of bathrooms required */
	bathrooms: number;
	/**
	 * Slug or name of the preferred property type (e.g. "house", "apartment").
	 * Compared against property_details.basic.property_type_id populated name/slug.
	 */
	propertyType: string;
	/** List of preferred property types */
	propertyTypes?: string[];
	/** Whether the tenant has pets */
	isHavingPets: boolean;
	/**
	 * Whether parking is essential for the tenant.
	 * When true, properties without parking score 0 on this criterion.
	 */
	parking: boolean;
	/**
	 * ISO date string of the tenant's desired earliest move-in date.
	 * e.g. "2026-12-01"
	 */
	moveInTiming: string;
	/**
	 * ISO date string of the tenant's latest acceptable move-in date.
	 * Defaults to 60 days after moveInTiming when omitted.
	 */
	moveInLatest?: string;
	/**
	 * Whether the tenant's budget is flexible (enables soft taper above budget).
	 * Defaults to false.
	 */
	isBudgetFlexible?: boolean;
	/**
	 * Max search radius in kilometres for the location score.
	 * Defaults to LOCATION_MAX_RADIUS_KM (10 km).
	 */
	maxRadiusKm?: number;
	/**
	 * Accessibility constraints
	 */
	accessibility?: {
		essentialFeatures?: string[];
		preferredFeatures?: string[];
	};
	/**
	 * Preferred property amenities
	 */
	amenities?: string[];
}

export interface PropertyMatchResult {
	/** Overall match score from 0–100 */
	score: number;
	/** Per-criterion breakdown */
	breakdown: MatchBreakdown;
	/** Human-readable reasons for each criterion */
	reasons: MatchReasons;
	/** Algorithm version used */
	algorithmVersion: "v1";
}

export interface MatchBreakdown {
	location: number;        // 0–20
	weeklyBudget: number;    // 0–20
	bedrooms: number;        // 0–12
	moveInTiming: number;    // 0–10
	accessibility: number;   // 0–10
	bathrooms: number;       // 0–8
	propertyType: number;    // 0–8
	pets: number;            // 0–7
	parking: number;         // 0–5
}

export interface MatchReasons {
	location: string;
	weeklyBudget: string;
	bedrooms: string;
	moveInTiming: string;
	accessibility: string;
	bathrooms: string;
	propertyType: string;
	pets: string;
	parking: string;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const WEIGHTS = {
	location: 20,
	weeklyBudget: 20,
	bedrooms: 12,
	moveInTiming: 10,
	accessibility: 10,
	bathrooms: 8,
	propertyType: 8,
	pets: 7,
	parking: 5
} as const;

const LOCATION_MAX_RADIUS_KM = 10;
const BUDGET_TAPER_CEILING = 0.10; // allow up to 10% over budget (flexible only)
const BEDROOM_EXCESS_REWARD_LIMIT = 2; // extra beds > +2 not additionally rewarded
const MOVE_IN_DEFAULT_WINDOW_DAYS = 60;

// ── Utility helpers ───────────────────────────────────────────────────────────

/**
 * Haversine distance between two lat/lng pairs, in kilometres.
 */
function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
	const R = 6371;
	const toRad = (d: number) => (d * Math.PI) / 180;
	const dLat = toRad(lat2 - lat1);
	const dLng = toRad(lng2 - lng1);
	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
	return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

function normalise(str: string): string {
	return str.toLowerCase().trim().replace(/\s+/g, " ");
}

// ── Per-criterion scorers ─────────────────────────────────────────────────────

function scoreLocation(
	prefs: TenantPreferences,
	property: IProperty
): { score: number; reason: string } {
	const maxRadius = prefs.maxRadiusKm ?? LOCATION_MAX_RADIUS_KM;
	const basic = property.property_details?.basic;

	const propSuburb = basic?.suburb || basic?.subrup || "";
	const propLat = parseFloat(basic?.latitude ?? "");
	const propLng = parseFloat(basic?.longitude ?? "");

	// Exact suburb name match → full score (checks both primary suburb and suburbs list)
	const preferredSuburbs = (prefs.suburbs && prefs.suburbs.length > 0 ? prefs.suburbs : [prefs.suburb]).filter(Boolean);
	if (preferredSuburbs.some((s) => normalise(s) === normalise(propSuburb))) {
		return { score: WEIGHTS.location, reason: `Exact suburb match (${propSuburb})` };
	}

	// Coordinates available → scale linearly inside the allowed radius
	if (!isNaN(propLat) && !isNaN(propLng) && prefs.lat && prefs.lng) {
		const distKm = haversineKm(prefs.lat, prefs.lng, propLat, propLng);
		if (distKm <= maxRadius) {
			const ratio = 1 - distKm / maxRadius;
			const pts = Math.round(WEIGHTS.location * ratio * 10) / 10;
			return {
				score: pts,
				reason: `${distKm.toFixed(1)} km away — partial location score`
			};
		}
		return {
			score: 0,
			reason: `Property is ${distKm.toFixed(1)} km away, outside the ${maxRadius} km radius`
		};
	}

	return { score: 0, reason: "Location could not be determined" };
}

function scoreWeeklyBudget(
	prefs: TenantPreferences,
	property: IProperty
): { score: number; reason: string } {
	const rent = property.property_details?.rent_details?.weekly_rent_price;
	if (rent == null) {
		return { score: 0, reason: "Weekly rent price not listed" };
	}

	if (rent <= prefs.weeklyBudget) {
		return { score: WEIGHTS.weeklyBudget, reason: `Rent \$${rent}/wk is within budget of \$${prefs.weeklyBudget}/wk` };
	}

	if (prefs.isBudgetFlexible) {
		const overBy = (rent - prefs.weeklyBudget) / prefs.weeklyBudget;
		if (overBy <= BUDGET_TAPER_CEILING) {
			const ratio = 1 - overBy / BUDGET_TAPER_CEILING;
			const pts = Math.round(WEIGHTS.weeklyBudget * ratio * 10) / 10;
			return {
				score: pts,
				reason: `Rent \$${rent}/wk is ${(overBy * 100).toFixed(0)}% over budget but within flexible taper`
			};
		}
	}

	return {
		score: 0,
		reason: `Rent \$${rent}/wk exceeds budget of \$${prefs.weeklyBudget}/wk`
	};
}

function scoreBedrooms(
	prefs: TenantPreferences,
	property: IProperty
): { score: number; reason: string } {
	const propBeds = property.property_details?.features?.no_of_bedrooms ?? 0;
	const required = prefs.bedrooms;

	if (propBeds < required) {
		return {
			score: 0,
			reason: `Property has ${propBeds} bed(s), need at least ${required}`
		};
	}

	const excess = propBeds - required;
	// Every extra bed beyond the minimum adds a small bonus capped at BEDROOM_EXCESS_REWARD_LIMIT
	const cappedExcess = Math.min(excess, BEDROOM_EXCESS_REWARD_LIMIT);
	const ratio = 1 + cappedExcess * 0.1; // +10% per extra bed, capped
	const pts = clamp(Math.round(WEIGHTS.bedrooms * Math.min(ratio, 1) * 10) / 10, 0, WEIGHTS.bedrooms);

	return {
		score: pts,
		reason: propBeds === required
			? `Exact bedroom match (${propBeds})`
			: `Property has ${propBeds} bed(s), ${excess} more than required`
	};
}

function scoreBathrooms(
	prefs: TenantPreferences,
	property: IProperty
): { score: number; reason: string } {
	const propBaths = property.property_details?.features?.no_of_bathrooms ?? 0;

	if (propBaths >= prefs.bathrooms) {
		return {
			score: WEIGHTS.bathrooms,
			reason: `Property has ${propBaths} bathroom(s), minimum is ${prefs.bathrooms}`
		};
	}

	return {
		score: 0,
		reason: `Property has ${propBaths} bathroom(s), need at least ${prefs.bathrooms}`
	};
}

function scoreMoveInTiming(
	prefs: TenantPreferences,
	property: IProperty
): { score: number; reason: string } {
	const availableFromRaw = property.property_details?.rent_details?.available_from;
	if (!availableFromRaw) {
		return { score: WEIGHTS.moveInTiming / 2, reason: "Available-from date not specified — partial score" };
	}

	const propAvailable = new Date(availableFromRaw);
	const tenantEarliest = new Date(prefs.moveInTiming);
	const tenantLatest = prefs.moveInLatest
		? new Date(prefs.moveInLatest)
		: new Date(tenantEarliest.getTime() + MOVE_IN_DEFAULT_WINDOW_DAYS * 86400000);

	if (isNaN(propAvailable.getTime()) || isNaN(tenantEarliest.getTime())) {
		return { score: 0, reason: "Invalid move-in date" };
	}

	// Property is available before tenant's latest date AND
	// tenant's window opens before property becomes unavailable (we don't track unavailable date)
	if (propAvailable <= tenantLatest) {
		if (propAvailable >= tenantEarliest) {
			// Perfect overlap — available exactly within the tenant's window
			return { score: WEIGHTS.moveInTiming, reason: `Available ${propAvailable.toDateString()} fits your move-in window` };
		}
		// Property is available before the tenant is ready — might still work (tenant can move later)
		const daysEarly = Math.ceil((tenantEarliest.getTime() - propAvailable.getTime()) / 86400000);
		if (daysEarly <= 30) {
			// Within 30 days early — partial score
			const ratio = 1 - daysEarly / 30;
			const pts = Math.round(WEIGHTS.moveInTiming * ratio * 10) / 10;
			return {
				score: pts,
				reason: `Available ${daysEarly} days before your earliest date — partial timing score`
			};
		}
		return {
			score: 0,
			reason: `Property available too early (${daysEarly} days before your window)`
		};
	}

	return {
		score: 0,
		reason: `Property not available until ${propAvailable.toDateString()}, after your latest move-in date`
	};
}

function scorePropertyType(
	prefs: TenantPreferences,
	property: IProperty
): { score: number; reason: string } {
	// property_type_id may be populated or just an ObjectId string.
	// We compare the populated name/slug if available; fall back to the raw string.
	const typeField = property.property_details?.basic?.property_type_id as any;
	let propTypeValue: string = "";

	if (typeField && typeof typeField === "object" && (typeField.slug || typeField.name)) {
		propTypeValue = typeField.slug ?? typeField.name;
	} else if (typeof typeField === "string") {
		propTypeValue = typeField;
	}

	if (!propTypeValue) {
		return { score: WEIGHTS.propertyType / 2, reason: "Property type not specified — partial score" };
	}

	const preferredTypes = (prefs.propertyTypes && prefs.propertyTypes.length > 0 ? prefs.propertyTypes : [prefs.propertyType]).filter(Boolean);
	if (preferredTypes.some((t) => normalise(propTypeValue) === normalise(t))) {
		return { score: WEIGHTS.propertyType, reason: `Property type matches: ${propTypeValue}` };
	}

	// Acceptable alternatives mapping (extend as needed)
	const ACCEPTABLE_ALTERNATIVES: Record<string, string[]> = {
		house: ["townhouse", "villa", "duplex"],
		apartment: ["unit", "flat", "studio"],
		townhouse: ["house", "villa"],
		unit: ["apartment", "flat"]
	};

	const alternatives = ACCEPTABLE_ALTERNATIVES[normalise(prefs.propertyType)] ?? [];
	if (alternatives.includes(normalise(propTypeValue))) {
		const pts = Math.round(WEIGHTS.propertyType * 0.6 * 10) / 10;
		return {
			score: pts,
			reason: `${propTypeValue} is an acceptable alternative to ${prefs.propertyType}`
		};
	}

	return {
		score: 0,
		reason: `Property type ${propTypeValue} does not match preferred ${prefs.propertyType}`
	};
}

function scorePets(
	prefs: TenantPreferences,
	property: IProperty
): { score: number; reason: string } {
	// The schema stores `pets` as a string enum but the TS interface uses `pet_allowed: boolean`.
	// We cast to `any` to access the runtime field name used in the Mongoose schema.
	const petPolicy = (property.property_details?.additional_information as any)?.pets as string | undefined;

	if (!prefs.isHavingPets) {
		// Tenant has no pets — always compatible
		return { score: WEIGHTS.pets, reason: "No pets — no restriction applies" };
	}

	if (!petPolicy) {
		return { score: WEIGHTS.pets / 2, reason: "Pet policy not specified — partial score" };
	}

	const policy = petPolicy.toUpperCase();

	if (policy === PATES_STATUS.allowed.toUpperCase()) {
		return { score: WEIGHTS.pets, reason: "Pets are allowed" };
	}

	if (policy === PATES_STATUS.case_by_case.toUpperCase()) {
		const pts = Math.round(WEIGHTS.pets * 0.5 * 10) / 10;
		return { score: pts, reason: "Pets considered case-by-case — partial score" };
	}

	// NOT_ALLOWED or DENIED
	return { score: 0, reason: "Property does not allow pets" };
}

function scoreParking(
	prefs: TenantPreferences,
	property: IProperty
): { score: number; reason: string } {
	const parkingField = property.property_details?.features?.parking;
	const hasParking = parkingField && parkingField !== "0" && parkingField !== "none" && parkingField !== "false";

	if (prefs.parking && !hasParking) {
		// Hard filter: tenant requires parking but property has none
		return { score: 0, reason: "Parking is required but not available at this property" };
	}

	if (!prefs.parking) {
		// Parking not essential — full score regardless
		return { score: WEIGHTS.parking, reason: "Parking not required" };
	}

	return { score: WEIGHTS.parking, reason: `Parking available: ${parkingField}` };
}

function scoreAccessibility(
	prefs: TenantPreferences,
	property: IProperty
): { score: number; reason: string } {
	const essential = prefs.accessibility?.essentialFeatures || [];
	const preferred = prefs.accessibility?.preferredFeatures || [];

	if (essential.length === 0 && preferred.length === 0) {
		return {
			score: WEIGHTS.accessibility,
			reason: "No accessibility constraints specified"
		};
	}

	// Collect all property features and amenities into a unified lowercase string
	const propDetails = property.property_details as any;
	const propertyFeatures: string[] = [];

	if (propDetails) {
		if (Array.isArray(propDetails.accessibility?.features)) propertyFeatures.push(...propDetails.accessibility.features);
		if (Array.isArray(propDetails.amenities_features)) propertyFeatures.push(...propDetails.amenities_features);
		if (Array.isArray(propDetails.nearby_amenities)) {
			propDetails.nearby_amenities.forEach((item: any) => {
				if (item?.key) propertyFeatures.push(item.key);
				if (item?.value) propertyFeatures.push(item.value);
			});
		}
		if (Array.isArray(propDetails.outdoor?.features)) propertyFeatures.push(...propDetails.outdoor.features);
		if (Array.isArray(propDetails.interior?.living_spaces)) propertyFeatures.push(...propDetails.interior.living_spaces);
		if (Array.isArray(propDetails.interior?.bathroom_features)) propertyFeatures.push(...propDetails.interior.bathroom_features);
		if (Array.isArray(propDetails.interior?.security_and_access)) propertyFeatures.push(...propDetails.interior.security_and_access);
		if (propDetails.additional_information?.description) propertyFeatures.push(propDetails.additional_information.description);
	}

	const combinedText = propertyFeatures.map((f) => String(f).toLowerCase()).join(" ");
	const hasAccessibilityBlock = Boolean(propDetails?.accessibility);
	const isAccessibilityConfirmed = !hasAccessibilityBlock || Boolean(propDetails?.accessibility?.confirmation_method);

	// Essential features are hard filters (score 0 if missing or unconfirmed)
	for (const feat of essential) {
		if (feat && (!combinedText.includes(feat.toLowerCase().trim()) || !isAccessibilityConfirmed)) {
			return {
				score: 0,
				reason: !isAccessibilityConfirmed
					? `Accessibility feature not yet confirmed: ${feat}`
					: `Missing essential accessibility feature: ${feat}`
			};
		}
	}

	// Preferred features add points
	if (preferred.length > 0) {
		const matched = preferred.filter((feat) => feat && combinedText.includes(feat.toLowerCase().trim()));
		const ratio = matched.length / preferred.length;
		const pts = Math.round(WEIGHTS.accessibility * ratio * 10) / 10;
		return {
			score: pts,
			reason: `Matches ${matched.length}/${preferred.length} preferred accessibility features`
		};
	}

	return {
		score: WEIGHTS.accessibility,
		reason: "All essential accessibility features met"
	};
}

// ── Main exported function ────────────────────────────────────────────────────

/**
 * Calculate the compatibility score (0–100) between a **single property** and
 * the tenant's preferences, based on Algorithm v1 (see WEIGHTS).
 *
 * This function is **pure** (no DB calls) so it can be called cheaply for
 * every property in a list without additional queries.
 *
 * @param property - The hydrated/lean property document from MongoDB
 * @param prefs    - Tenant preference object
 * @returns        A {@link PropertyMatchResult} with score, breakdown, and reasons
 */
export function calculatePropertyMatchScore(
	property: IProperty,
	prefs: TenantPreferences
): PropertyMatchResult {
	const loc = scoreLocation(prefs, property);
	const budget = scoreWeeklyBudget(prefs, property);
	const beds = scoreBedrooms(prefs, property);
	const moveIn = scoreMoveInTiming(prefs, property);
	const access = scoreAccessibility(prefs, property);
	const baths = scoreBathrooms(prefs, property);
	const propType = scorePropertyType(prefs, property);
	const pets = scorePets(prefs, property);
	const park = scoreParking(prefs, property);

	const breakdown: MatchBreakdown = {
		location: loc.score,
		weeklyBudget: budget.score,
		bedrooms: beds.score,
		moveInTiming: moveIn.score,
		accessibility: access.score,
		bathrooms: baths.score,
		propertyType: propType.score,
		pets: pets.score,
		parking: park.score
	};

	const reasons: MatchReasons = {
		location: loc.reason,
		weeklyBudget: budget.reason,
		bedrooms: beds.reason,
		moveInTiming: moveIn.reason,
		accessibility: access.reason,
		bathrooms: baths.reason,
		propertyType: propType.reason,
		pets: pets.reason,
		parking: park.reason
	};

	const rawScore = Object.values(breakdown).reduce((sum, v) => sum + v, 0);
	const score = Math.round(clamp(rawScore, 0, 100));

	return { score, breakdown, reasons, algorithmVersion: "v1" };
}

/**
 * Annotate a list of properties with their match score for a given tenant.
 * Returns the list sorted by descending score.
 *
 * Usage in a controller:
 * ```ts
 * const prefs: TenantPreferences = { suburb, lat, lng, weeklyBudget, ... };
 * const annotated = annotatePropertiesWithMatchScore(properties, prefs);
 * ```
 */
export function annotatePropertiesWithMatchScore<T extends IProperty>(
	properties: T[],
	prefs: TenantPreferences
): Array<T & {
	matchScore: number;
	matchPercentage: number;
	matching_percentage: number;
	matchBreakdown: MatchBreakdown;
	matchReasons: MatchReasons;
}> {
	return properties
		.map((property) => {
			const result = calculatePropertyMatchScore(property, prefs);
			return {
				...property,
				matchScore: result.score,
				matchPercentage: result.score,
				matching_percentage: result.score,
				matchBreakdown: result.breakdown,
				matchReasons: result.reasons
			};
		})
		.sort((a, b) => b.matchScore - a.matchScore);
}

// ── Legacy compatibility wrapper ──────────────────────────────────────────────

/**
 * @deprecated Use {@link calculatePropertyMatchScore} directly with a property
 * document for scalable, per-property scoring.
 *
 * This wrapper queries for a matching property and returns the score for the
 * first result. Kept for backward compatibility.
 */
export const matchingPropertyPercentage = async (
	suburb: string,
	lat: number,
	lng: number,
	weeklyBudget: number,
	bedrooms: number,
	bathrooms: number,
	propertyType: string,
	isHavingPets: boolean,
	parking: boolean,
	moveInTiming: string
): Promise<number> => {
	const prefs: TenantPreferences = {
		suburb,
		lat,
		lng,
		weeklyBudget,
		bedrooms,
		bathrooms,
		propertyType,
		isHavingPets,
		parking,
		moveInTiming
	};

	// Fetch a sample property to demonstrate; callers should use
	// calculatePropertyMatchScore(property, prefs) per-property instead.
	const property = await PropertyModel.findOne({ is_active: true }).lean() as IProperty | null;
	if (!property) return 0;

	return calculatePropertyMatchScore(property, prefs).score;
};

// ── User Preference Resolution & List Annotation ─────────────────────────────

export interface TenantPreferencesResolution {
	tenantPrefs: TenantPreferences | null;
	matchingState: "scored" | "no_preference" | "guest";
	preferenceSource: "user_preference" | "tenant_property_post" | null;
}

/**
 * Resolves the tenant matching preferences for a given user.
 * Priority order:
 * 1. Explicit user preferences saved via the preference modal (UserPreferenceModel)
 * 2. Tenant's most recent active property post (PropatyPostModel)
 * 3. Fallback: user logged in but has no preferences ("no_preference")
 * 4. Fallback: unauthenticated guest ("guest")
 */
export const getTenantPreferences = async (
	userId?: Types.ObjectId | string | null
): Promise<TenantPreferencesResolution> => {
	if (!userId) {
		return { tenantPrefs: null, matchingState: "guest", preferenceSource: null };
	}

	try {
		// 1. Check UserPreferenceModel (from user preference modal)
		const userPref = await UserPreferenceModel.findOne({
			user_id: userId as any,
			is_active: true
		}).lean();

		if (userPref) {
			const rawSuburbs = userPref.suburbs && userPref.suburbs.length > 0 ? userPref.suburbs : (userPref.suburb ? [userPref.suburb] : []);
			const rawPropertyTypes = userPref.property_types && userPref.property_types.length > 0 ? userPref.property_types : (userPref.property_type ? [userPref.property_type] : []);
			const tenantPrefs: TenantPreferences = {
				suburb: userPref.suburb ?? (rawSuburbs[0] || ""),
				suburbs: rawSuburbs,
				lat: Number(userPref.lat) || 0,
				lng: Number(userPref.lng) || 0,
				weeklyBudget: Number(userPref.max_budget ?? userPref.weekly_budget) || 0,
				minBudget: Number(userPref.min_budget) || 0,
				maxBudget: Number(userPref.max_budget ?? userPref.weekly_budget) || 0,
				isBudgetFlexible: Boolean(userPref.is_budget_flexible),
				bedrooms: Number(userPref.bedrooms) || 0,
				bathrooms: Number(userPref.bathrooms) || 0,
				propertyType: String(userPref.property_type ?? userPref.property_type_id ?? (rawPropertyTypes[0] || "")),
				propertyTypes: rawPropertyTypes,
				isHavingPets: Boolean(userPref.is_having_pets),
				parking: Boolean(userPref.parking),
				moveInTiming: userPref.move_in_timing
					? new Date(userPref.move_in_timing).toISOString().split("T")[0]
					: new Date().toISOString().split("T")[0],
				moveInLatest: userPref.move_in_latest
					? new Date(userPref.move_in_latest).toISOString().split("T")[0]
					: undefined,
				maxRadiusKm: Number(userPref.max_radius_km) || 10,
				accessibility: {
					essentialFeatures: userPref.accessibility?.essential_features ?? [],
					preferredFeatures: userPref.accessibility?.preferred_features ?? []
				},
				amenities: userPref.amenities ?? []
			};

			return {
				tenantPrefs,
				matchingState: "scored",
				preferenceSource: "user_preference"
			};
		}

		// 2. Fall back to PropatyPostModel (if tenant created a property post)
		const latestPost = await PropatyPostModel.findOne({
			created_by: userId as any,
			is_active: true
		})
			.sort({ createdAt: -1 })
			.lean();

		if (latestPost) {
			const tenantPrefs: TenantPreferences = {
				suburb: latestPost.rentalCityPreference ?? latestPost.location ?? "",
				lat: Number(latestPost.latitude) || 0,
				lng: Number(latestPost.longitude) || 0,
				weeklyBudget: Number(latestPost.end_price) || 0,
				bedrooms: Number(latestPost.bedrooms) || 0,
				bathrooms: Number(latestPost.bathrooms) || 0,
				propertyType: String(latestPost.property_type_object_id ?? ""),
				isHavingPets: !!(latestPost.pets && latestPost.pets.toUpperCase() !== "NONE"),
				parking: Number(latestPost.garages) > 0,
				moveInTiming: latestPost.move_in_requirements ?? new Date().toISOString().split("T")[0]
			};

			return {
				tenantPrefs,
				matchingState: "scored",
				preferenceSource: "tenant_property_post"
			};
		}

		// 3. User is logged in but has no preferences saved anywhere
		return {
			tenantPrefs: null,
			matchingState: "no_preference",
			preferenceSource: null
		};
	} catch (error) {
		console.error("Error resolving tenant preferences:", error);
		return {
			tenantPrefs: null,
			matchingState: "no_preference",
			preferenceSource: null
		};
	}
};

/**
 * Attaches matching scores or null placeholders to a list of properties,
 * and builds the matching envelope metadata.
 */
export const applyMatchingScoreToProperties = (
	propertiesWithStatus: any[],
	resolution: TenantPreferencesResolution
): { propertiesWithScore: any[]; matchingMeta: any } => {
	const { matchingState, tenantPrefs, preferenceSource } = resolution;
	let propertiesWithScore: any[];

	if (matchingState === "scored" && tenantPrefs) {
		propertiesWithScore = annotatePropertiesWithMatchScore(propertiesWithStatus as any[], tenantPrefs);
	} else {
		propertiesWithScore = propertiesWithStatus.map((p) => ({
			...p,
			matchScore: null,
			matchPercentage: null,
			matching_percentage: null,
			matchBreakdown: null,
			matchReasons: null
		}));
	}

	const matchingMeta = {
		enabled: matchingState === "scored",
		algorithm_version: "v1",
		preference_source: preferenceSource,
		state: matchingState,
		message:
			matchingState === "no_preference"
				? "Complete your rental preferences to see personalised match scores."
				: null
	};

	return { propertiesWithScore, matchingMeta };
};

