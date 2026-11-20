// try {
// 	const { page = 1, limit = 10 } = req.params;
// 	const sortBy = 'created_date';
// 	const sortOrder = 'desc';
// 	const queryParams = req.query;

// 	// ============ 1. FETCH ALL ACTIVE PROPERTIES ============
// 	let properties = await PropatyPostModel.find({ is_active: true })
// 		.populate('property_type_object_id')
// 		.populate('created_by')
// 		.lean();

// 	console.log(`📊 Total records before filtering: ${properties.length}`);

// 	// ============ 2. CHECK IF ANY FILTERS EXIST ============
// 	const hasFilters = Object.keys(queryParams).length > 0;

// 	// ============ 3. APPLY FILTERS ONLY IF QUERY PARAMS EXIST ============
// 	if (hasFilters) {
// 		properties = applyFilters(properties, queryParams);
// 	} else {
// 		console.log('🚫 No query parameters found - returning all active properties');
// 	}

// 	console.log(`✅ Final records after all filters: ${properties.length}`);

// 	// ============ 4. APPLY PAGINATION AND SORTING ============
// 	const paginatedData = await paginateAndSort(properties, page, limit, sortBy, sortOrder);

// 	// ============ 5. RETURN RESPONSE ============
// 	return res.status(StatusCodes.OK).json({
// 		success: true,
// 		message: "Property listings fetched successfully",
// 		result: paginatedData.data,
// 		pagination: paginatedData.pagination
// 	});

// 	// ============ HELPER FUNCTIONS ============

// 	// Helper function to safely convert any value to number
// 	const toNumber = (value: any): number => {
// 		if (value === null || value === undefined) return 0;
// 		if (typeof value === 'number') return value;
// 		if (typeof value === 'string') {
// 			const num = parseFloat(value);
// 			return isNaN(num) ? 0 : num;
// 		}
// 		return 0;
// 	};

// 	// Main filter function
// 	function applyFilters(properties: any[], filters: any) {
// 		let filteredProperties = [...properties];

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
// 			search
// 		} = filters;

// 		// Apply price filter (range overlap)
// 		if (start_price || end_price) {
// 			const minPrice = toNumber(start_price);
// 			const maxPrice = toNumber(end_price) || Infinity;

// 			filteredProperties = filteredProperties.filter(item => {
// 				const itemStart = toNumber(item.start_price);
// 				const itemEnd = toNumber(item.end_price) || itemStart;

// 				// Check if ranges overlap
// 				return itemStart <= maxPrice && itemEnd >= minPrice;
// 			});
// 			console.log(`💰 After price filter: ${filteredProperties.length} records`);
// 		}

// 		// Apply size filter (range overlap)
// 		if (start_size || end_size) {
// 			const minSize = toNumber(start_size);
// 			const maxSize = toNumber(end_size) || Infinity;

// 			filteredProperties = filteredProperties.filter(item => {
// 				const itemStart = toNumber(item.start_size);
// 				const itemEnd = toNumber(item.end_size) || itemStart;

// 				// Check if ranges overlap
// 				return itemStart <= maxSize && itemEnd >= minSize;
// 			});
// 			console.log(`📏 After size filter: ${filteredProperties.length} records`);
// 		}

// 		// Apply garages filter (minimum)
// 		if (garages) {
// 			const minGarages = toNumber(garages);
// 			filteredProperties = filteredProperties.filter(item => {
// 				const itemGarages = toNumber(item.garages);
// 				return itemGarages >= minGarages;
// 			});
// 			console.log(`🚗 After garages filter: ${filteredProperties.length} records`);
// 		}

// 		// Apply bathrooms filter (minimum)
// 		if (bathrooms) {
// 			const minBathrooms = toNumber(bathrooms);
// 			filteredProperties = filteredProperties.filter(item => {
// 				const itemBathrooms = toNumber(item.bathrooms);
// 				return itemBathrooms >= minBathrooms;
// 			});
// 			console.log(`🛁 After bathrooms filter: ${filteredProperties.length} records`);
// 		}

// 		// Apply bedrooms filter (minimum)
// 		if (bedrooms) {
// 			const minBedrooms = toNumber(bedrooms);
// 			filteredProperties = filteredProperties.filter(item => {
// 				const itemBedrooms = toNumber(item.bedrooms);
// 				return itemBedrooms >= minBedrooms;
// 			});
// 			console.log(`🛏️ After bedrooms filter: ${filteredProperties.length} records`);
// 		}

// 		// Apply balcony filter (minimum)
// 		if (balcony) {
// 			const minBalcony = toNumber(balcony);
// 			filteredProperties = filteredProperties.filter(item => {
// 				const itemBalcony = toNumber(item.balcony);
// 				return itemBalcony >= minBalcony;
// 			});
// 			console.log(`🏞️ After balcony filter: ${filteredProperties.length} records`);
// 		}

// 		// Apply amenities filter
// 		if (amenities && Array.isArray(amenities) && amenities.length > 0) {
// 			console.log('🎯 Filtering by amenities:', amenities);

// 			// Sanitize input amenities
// 			const validAmenities = amenities
// 				.filter(a => a && typeof a === 'string')
// 				.map(a => a.trim().toLowerCase())
// 				.filter(a => a.length > 0);

// 			if (validAmenities.length === 0) {
// 				console.log('⚠️ No valid amenities to filter by');
// 			} else {
// 				filteredProperties = filteredProperties.filter(item => {
// 					// Check property has amenities
// 					if (!item?.amenities || !Array.isArray(item.amenities)) {
// 						return false;
// 					}

// 					// Process property amenities safely
// 					const propertyAmenities = item.amenities
// 						.filter(a => a != null && typeof a === 'string')
// 						.flatMap(a => {
// 							try {
// 								return a.split(',').map(s => s.trim().toLowerCase());
// 							} catch (error) {
// 								console.error('Error processing amenity:', a, error);
// 								return [];
// 							}
// 						})
// 						.filter(s => s.length > 0);

// 					// LOGIC: Use .some() for OR logic (must have Gym OR Pool)
// 					// Change to .every() for AND logic (must have Gym AND Pool)
// 					const hasRequiredAmenities = validAmenities.some(reqAmenity =>
// 						propertyAmenities.includes(reqAmenity)
// 					);
// 					return hasRequiredAmenities;
// 				});

// 				console.log(`🎯 After amenities filter: ${filteredProperties.length} records`);
// 			}
// 		}

// 		// Apply search filter
// 		if (search) {
// 			const searchTerm = String(search).toLowerCase();
// 			filteredProperties = filteredProperties.filter(item => {
// 				const subject = (item.subject || '').toLowerCase();
// 				const location = Array.isArray(item.location)
// 					? item.location.join(' ').toLowerCase()
// 					: (item.location || '').toLowerCase();
// 				const about = (item.about_post || '').toLowerCase();

// 				return subject.includes(searchTerm) ||
// 					location.includes(searchTerm) ||
// 					about.includes(searchTerm);
// 			});
// 			console.log(`🔍 After search filter: ${filteredProperties.length} records`);
// 		}

// 		return filteredProperties;
// 	}

// } catch (error) {
// 	console.error('❌ Error in property filter:', error);
// 	return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
// 		success: false,
// 		message: "Error fetching property listings",
// 		error: error.message
// 	});
// }



//  "result": [
//         {
//             "_id": "694a727b1cf3cd1ad4d16c29",
            
//         }
//     ],
//     "pagination": {
//         "totalItems": 5,
//         "totalPages": 5,
//         "currentPage": 1,
//         "limit": "1"
//     }