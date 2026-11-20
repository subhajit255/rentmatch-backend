import { ObjectId } from "mongoose";
import PropertyModel from "../model/models/propertyModel/Property.model";
import WishlistPropertyModel from "../model/models/propertyModel/WishlistPropertyModel.model";
import RequestPropertyPostModel from "../model/models/propertyModel/propertyPostModel/requestPropertyPost.model";
import RequestPropertyModel from "../model/models/propertyModel/requestProperty.model";
import MemberSubscriptionModel from "../model/models/usersManagmentModel/memberSubscription.model";
import { log } from "util";

export const findWishlistProperty = async (propertyId: any, userDetails: any): Promise<any> => {
	const filter = {
		property_object_id: propertyId as any,
		user_object_id: userDetails._id,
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
		property_post_object_id: propertyId as any,
	};
	if (requestedBy) filter.requested_by = requestedBy;
	// Once WishlistPropertyModel is available:
	const requestPrperty = await RequestPropertyPostModel.find(filter).lean();
	return requestPrperty;
};


export const normalizeAmenities = (field: any) => {
	if (!field) return [];

	// Case 1: Array with single comma-separated string (common legacy format)
	if (Array.isArray(field) && field.length === 1 && typeof field[0] === 'string' && field[0].includes(',')) {
		return field[0].split(',').map(s => s.trim()).filter(Boolean);
	}

	// Case 2: Array of strings (ideal format)
	if (Array.isArray(field)) {
		return field
			.filter(item => typeof item === 'string' && item.trim())
			.map(item => item.trim());
	}

	// Case 3: Raw comma-separated string
	if (typeof field === 'string') {
		return field.split(',').map(s => s.trim()).filter(Boolean);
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
}



// export const PropertyCountTypeWise = async () => {
// 	const result = await PropertyModel.aggregate([
// 		{
// 			$group: {
// 				_id: "$property_details.basic.property_type_id",
// 				count: { $sum: 1 }
// 			}
// 		},

// 		// Populate property_type_id
// 		{
// 			$lookup: {
// 				from: "property_types",          // <-- your collection name
// 				localField: "_id",
// 				foreignField: "_id",
// 				as: "property_type"
// 			}
// 		},

// 		{
// 			$unwind: {
// 				path: "$property_type",
// 				preserveNullAndEmptyArrays: true
// 			}
// 		},

// 		{
// 			$project: {
// 				_id: 0,
// 				// property_type_id: "$_id",
// 				count: 1,
// 				property_type: "$property_type"   // FULL DETAILS
// 			}
// 		}
// 	]);

// 	return result;
// };