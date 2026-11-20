import mongoose from "mongoose";
import { Aggregate, Model } from 'mongoose';


interface PaginateOptions {
	page?: number;
	limit?: number;
}

interface PaginationOptions {
	page?: number;
	limit?: number;
}

interface SortRule {
	field: string;
	order?: "asc" | "desc";
}

interface SearchRule {
	keyword: string;
	fields: string[];
}

interface RangeRule {
	field: string;
	min?: number;
	max?: number;
}

interface DateRangeRule {
	field: string;
	from?: Date | string;
	to?: Date | string;
}

interface FilterRule {
	field: string;
	operator: "eq" | "ne" | "in" | "nin" | "gt" | "lt" | "gte" | "lte";
	value: any;
}

interface AdvancedFilterOptions {
	search?: SearchRule;
	filters?: FilterRule[];
	range?: RangeRule[];
	dateRange?: DateRangeRule[];
	sort?: SortRule[];
	select?: string[];
}
export async function paginateQuery<T>(
	query: any,
	options: PaginateOptions = {}
) {
	const page = options.page || 1;
	const limit = options.limit || 10;
	const skip = (page - 1) * limit;

	// was `if (!query)`, which returned an empty page for every real query and crashed on a null one
	if (query) {
		const [data, total] = await Promise.all([
			query.clone().skip(skip).limit(limit),
			query.clone().countDocuments(),
		]);

		return {
			currentPage: page,
			totalPages: Math.ceil(total / limit),
			totalItems: total,
			data,
		};
	} else {
		return {
			currentPage: page,
			totalPages: 0,
			totalItems: 0,
			data: [],
		}
	}
}


export async function advancedFilterPaginate<T>(
	source: any,
	payload: any
) {
	// console.log("payload", payload);
	const page = Number(payload.page) || 1;
	const limit = Number(payload.limit) || 10;
	const skip = (page - 1) * limit;

	let data: T[] = [];
	let total = 0;

	/* ============================
	   BUILD FILTER CONDITIONS
	============================ */
	const buildCondition = (rule: any) => {
		switch (rule.operator) {
			case "eq": return { [rule.field]: rule.value };
			case "ne": return { [rule.field]: { $ne: rule.value } };
			case "gt": return { [rule.field]: { $gt: rule.value } };
			case "gte": return { [rule.field]: { $gte: rule.value } };
			case "lt": return { [rule.field]: { $lt: rule.value } };
			case "lte": return { [rule.field]: { $lte: rule.value } };
			case "between":
				return {
					[rule.field]: { $gte: rule.value[0], $lte: rule.value[1] }
				};
			case "in": return { [rule.field]: { $in: rule.value } };
			case "nin": return { [rule.field]: { $nin: rule.value } };
			case "like":
				return {
					[rule.field]: { $regex: rule.value, $options: "i" }
				};
			default: return {};
		}
	};

	const andConditions =
		payload.filters?.AND?.map(buildCondition) || [];

	const orConditions =
		payload.filters?.OR?.map(buildCondition) || [];

	/* ============================
	   SEARCH CONDITION
	============================ */
	let searchCondition = [];
	if (payload.search?.value && payload.search?.fields?.length) {
		searchCondition = payload.search.fields.map((field: string) => ({
			[field]: { $regex: payload.search.value, $options: "i" },
		}));
	}

	/* ============================
	   SORT CONDITION
	============================ */
	const sortCondition =
		payload.sort?.reduce((acc: any, s: any) => {
			acc[s.field] = s.order === "asc" ? 1 : -1;
			return acc;
		}, {}) || { createdAt: -1 };

	/* ============================
	   AGGREGATE SOURCE
	============================ */
	if (source instanceof mongoose.Aggregate) {
		const pipeline = [...source.pipeline()];

		const matchStage: any = {};
		if (andConditions.length) matchStage.$and = andConditions;
		if (orConditions.length) matchStage.$or = orConditions;
		if (searchCondition.length) matchStage.$or = [
			...(matchStage.$or || []),
			...searchCondition,
		];

		if (Object.keys(matchStage).length) {
			pipeline.unshift({ $match: matchStage });
		}

		const dataPipeline = [
			...pipeline,
			{ $sort: sortCondition },
			{ $skip: skip },
			{ $limit: limit },
		];

		const countPipeline = [
			...pipeline,
			{ $count: "total" },
		];
		const [dataResult, countResult] = await Promise.all([
			(source as any)?.aggregate(dataPipeline),
			(source as any)?.aggregate(countPipeline),
		]);

		data = dataResult;
		total = countResult[0]?.total || 0;
	}

	/* ============================
	   FIND QUERY SOURCE
	============================ */
	else if (source instanceof mongoose.Query) {
		const match: any = {};
		if (andConditions.length) match.$and = andConditions;
		if (orConditions.length) match.$or = orConditions;
		if (searchCondition.length) match.$or = [
			...(match.$or || []),
			...searchCondition,
		];

		let query = source.find(match).sort(sortCondition);

		const [dataResult, count] = await Promise.all([
			query.clone().skip(skip).limit(limit).lean(),
			query.clone().countDocuments(),
		]);

		data = dataResult;
		total = count;
	}

	/* ============================
	   ARRAY SOURCE
	============================ */
	else if (Array.isArray(source)) {
		let filtered = [...source];

		const applyRule = (item: any, rule: any) => {
			const val = item[rule.field];
			switch (rule.operator) {
				case "eq": return val === rule.value;
				case "between": return val >= rule.value[0] && val <= rule.value[1];
				case "like": return String(val).toLowerCase().includes(rule.value.toLowerCase());
				default: return true;
			}
		};

		filtered = filtered.filter(item =>
			andConditions.every((rule: any) => applyRule(item, rule))
		);

		if (payload.search?.value) {
			filtered = filtered.filter(item =>
				payload.search.fields.some((f: string) =>
					String(item[f] ?? "").toLowerCase().includes(payload.search.value.toLowerCase())
				)
			);
		}

		total = filtered.length;
		data = filtered.slice(skip, skip + limit);
	}

	/* ============================
	   FINAL RESPONSE
	============================ */

	// return {
	// 	currentPage: page,
	// 	totalPages: Math.ceil(total / limit),
	// 	totalItems: total,
	// 	data,
	// };
	return {
		data,
		// pagination: {
		currentPage: page,
		totalPages: Math.ceil(total / limit),
		totalItems: total,
		limit,
		// },
	};
}

// ==================== UTILITY FUNCTION ====================
/**
 * Advanced Filter & Pagination Utility
 * Handles complex filtering, sorting, and pagination in memory
 */
export const advancedFilterPaginateaa = (
	data: any[],
	payload: {
		page: number;
		limit: number;
		search?: {
			value: string;
			fields: string[];
		};
		filters?: {
			AND?: any[];
			OR?: any[];
		};
		sort?: Array<{
			field: string;
			order: 'asc' | 'desc';
		}>;
	}
) => {
	try {
		let filteredData = [...data];
		const { page, limit, search, filters, sort } = payload;

		// ============ 1. APPLY FILTERS ============
		if (filters) {
			// Apply AND conditions
			if (filters.AND && filters.AND.length > 0) {
				filteredData = filteredData.filter(item => {
					return filters.AND!.every(condition => {
						return evaluateCondition(item, condition);
					});
				});
			}

			// Apply OR conditions
			if (filters.OR && filters.OR.length > 0) {
				filteredData = filteredData.filter(item => {
					return filters.OR!.some(condition => {
						return evaluateCondition(item, condition);
					});
				});
			}
		}

		// ============ 2. APPLY SEARCH ============
		if (search && search.value && search.fields && search.fields.length > 0) {
			const searchTerm = String(search.value).toLowerCase().trim();
			filteredData = filteredData.filter(item => {
				return search.fields.some(field => {
					const fieldValue = getNestedValue(item, field);
					if (fieldValue === null || fieldValue === undefined) return false;

					// Handle different data types
					if (Array.isArray(fieldValue)) {
						return fieldValue.some(val =>
							String(val).toLowerCase().includes(searchTerm)
						);
					}
					return String(fieldValue).toLowerCase().includes(searchTerm);
				});
			});
		}

		// ============ 3. APPLY SORTING ============
		if (sort && sort.length > 0) {
			filteredData.sort((a, b) => {
				for (const sortItem of sort) {
					const fieldA = getNestedValue(a, sortItem.field);
					const fieldB = getNestedValue(b, sortItem.field);

					// Handle null/undefined
					if (fieldA === null || fieldA === undefined) return 1;
					if (fieldB === null || fieldB === undefined) return -1;

					// Compare based on type
					let comparison = 0;
					if (typeof fieldA === 'number' && typeof fieldB === 'number') {
						comparison = fieldA - fieldB;
					} else if (fieldA instanceof Date && fieldB instanceof Date) {
						comparison = fieldA.getTime() - fieldB.getTime();
					} else {
						comparison = String(fieldA).localeCompare(String(fieldB));
					}

					if (comparison !== 0) {
						return sortItem.order === 'desc' ? -comparison : comparison;
					}
				}
				return 0;
			});
		}

		// ============ 4. APPLY PAGINATION ============
		const totalItems = filteredData.length;
		const totalPages = Math.ceil(totalItems / limit);
		const currentPage = Math.min(page, totalPages || 1);
		const startIndex = (currentPage - 1) * limit;
		const endIndex = startIndex + limit;

		const paginatedData = filteredData.slice(startIndex, endIndex);

		// ============ 5. RETURN RESULT ============
		return {
			data: paginatedData,
			pagination: {
				totalItems,
				totalPages,
				currentPage,
				limit,
				hasNextPage: currentPage < totalPages,
				hasPrevPage: currentPage > 1,
				nextPage: currentPage < totalPages ? currentPage + 1 : null,
				prevPage: currentPage > 1 ? currentPage - 1 : null,
			}
		};
	} catch (error) {
		console.error('Error in advancedFilterPaginateaa:', error);
		return {
			data: [],
			pagination: {
				totalItems: 0,
				totalPages: 0,
				currentPage: payload.page,
				limit: payload.limit,
				hasNextPage: false,
				hasPrevPage: false,
				nextPage: null,
				prevPage: null,
			}
		};
	}
};

/**
 * Evaluate a single filter condition
 */
const evaluateCondition = (item: any, condition: any): boolean => {
	const { field, operator, value } = condition;
	const fieldValue = getNestedValue(item, field);

	// Handle different operators
	switch (operator) {
		// Equality operators
		case 'eq':
			return fieldValue == value;
		case 'ne':
			return fieldValue != value;
		case 'strict_eq':
			return fieldValue === value;
		case 'strict_ne':
			return fieldValue !== value;

		// Comparison operators
		case 'gt':
			return compareValues(fieldValue, value) > 0;
		case 'gte':
			return compareValues(fieldValue, value) >= 0;
		case 'lt':
			return compareValues(fieldValue, value) < 0;
		case 'lte':
			return compareValues(fieldValue, value) <= 0;

		// Array operators
		case 'in':
			return Array.isArray(value) && value.includes(fieldValue);
		case 'nin':
			return Array.isArray(value) && !value.includes(fieldValue);
		case 'contains':
			return Array.isArray(fieldValue) && fieldValue.includes(value);
		case 'not_contains':
			return Array.isArray(fieldValue) && !fieldValue.includes(value);

		// String operators
		case 'like':
			return String(fieldValue).toLowerCase().includes(String(value).toLowerCase());
		case 'startsWith':
			return String(fieldValue).toLowerCase().startsWith(String(value).toLowerCase());
		case 'endsWith':
			return String(fieldValue).toLowerCase().endsWith(String(value).toLowerCase());

		// Range operators
		case 'between':
			return Array.isArray(value) &&
				value.length === 2 &&
				fieldValue >= value[0] &&
				fieldValue <= value[1];

		case 'numeric_between':
			// Handle string numbers
			const numField = parseFloat(String(fieldValue)) || 0;
			const min = parseFloat(String(value[0])) || 0;
			const max = parseFloat(String(value[1])) || Infinity;
			return numField >= min && numField <= max;

		// Null/undefined operators
		case 'is_null':
			return fieldValue === null || fieldValue === undefined;
		case 'is_not_null':
			return fieldValue !== null && fieldValue !== undefined;

		// Date operators
		case 'date_eq':
			return new Date(fieldValue).toDateString() === new Date(value).toDateString();
		case 'date_gt':
			return new Date(fieldValue) > new Date(value);
		case 'date_gte':
			return new Date(fieldValue) >= new Date(value);
		case 'date_lt':
			return new Date(fieldValue) < new Date(value);
		case 'date_lte':
			return new Date(fieldValue) <= new Date(value);

		// Custom operators for property posts
		case 'price_range_overlap':
			// Check if property price range overlaps with filter range
			const itemStartPrice = parseFloat(String(fieldValue)) || 0;
			const itemEndPrice = parseFloat(String(getNestedValue(item, condition.endField || 'end_price'))) || 0;
			const filterMin = parseFloat(String(value[0])) || 0;
			const filterMax = parseFloat(String(value[1])) || Infinity;

			return (itemStartPrice <= filterMax && itemEndPrice >= filterMin);

		case 'size_range_overlap':
			// Check if property size range overlaps with filter range
			const itemStartSize = parseFloat(String(fieldValue)) || 0;
			const itemEndSize = parseFloat(String(getNestedValue(item, condition.endField || 'end_size'))) || 0;
			const filterMinSize = parseFloat(String(value[0])) || 0;
			const filterMaxSize = parseFloat(String(value[1])) || Infinity;

			return (itemStartSize <= filterMaxSize && itemEndSize >= filterMinSize);

		default:
			return true;
	}
};

/**
 * Get nested value from object using dot notation
 */
const getNestedValue = (obj: any, path: string): any => {
	if (!obj || !path) return null;

	const keys = path.split('.');
	let value = obj;

	for (const key of keys) {
		if (value === null || value === undefined) return null;
		value = value[key];
	}

	return value;
};

/**
 * Compare two values of potentially different types
 */
const compareValues = (a: any, b: any): number => {
	// Handle null/undefined
	if (a === null || a === undefined) return -1;
	if (b === null || b === undefined) return 1;

	// Convert to numbers if both are numeric strings
	const aNum = parseFloat(a);
	const bNum = parseFloat(b);

	if (!isNaN(aNum) && !isNaN(bNum)) {
		return aNum - bNum;
	}

	// Compare as dates if both are dates
	if (a instanceof Date && b instanceof Date) {
		return a.getTime() - b.getTime();
	}

	// Compare as strings
	return String(a).localeCompare(String(b));
};

export async function paginateAndSort<T>(
	items: T[],
	page?: string | number,
	limit?: string | number,
	sortBy: keyof T = 'created_date' as any,
	sortOrder: 'asc' | 'desc' = 'desc'
) {
	// 1. Sort items
	const sortedItems = [...items].sort((a, b) => {
		// Handle date fields specially
		if (sortBy === 'created_date' || sortBy.toString().includes('date')) {
			const dateA = (a[sortBy] as any) ? new Date(a[sortBy] as any).getTime() : 0;
			const dateB = (b[sortBy] as any) ? new Date(b[sortBy] as any).getTime() : 0;
			return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
		}

		// Generic comparison for other fields
		const valA = a[sortBy] as any;
		const valB = b[sortBy] as any;

		if (sortOrder === 'desc') {
			return valB > valA ? 1 : valB < valA ? -1 : 0;
		}
		return valA > valB ? 1 : valA < valB ? -1 : 0;
	});

	// 2. Pagination (same as above)
	const pageNum = Math.max(1, parseInt(String(page)) || 1);
	const limitNum = Math.max(1, Math.min(100, parseInt(String(limit)) || 10));
	const totalItems = sortedItems.length;
	const totalPages = Math.ceil(totalItems / limitNum);
	const currentPage = Math.min(pageNum, totalPages || 1);
	const startIndex = (currentPage - 1) * limitNum;

	const paginatedData = sortedItems.slice(startIndex, startIndex + limitNum);

	return {
		data: paginatedData,
		pagination: {
			currentPage,
			totalPages,
			totalItems,
			limit: limitNum,
			hasNext: currentPage < totalPages,
			hasPrev: currentPage > 1
		}
	};
}