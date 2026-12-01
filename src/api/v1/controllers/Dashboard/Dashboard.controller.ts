import e, { Request, Response } from "express";
import { getDetailsByEmail } from "../../../../services/common/commonFunction.service";
import { ROLES } from "../../../../constants/roles/roles";
import PropatyPostModel from "../../../../model/models/propertyModel/propertyPostModel/propatyPost.model";
import WishlistPropertyModel from "../../../../model/models/propertyModel/WishlistPropertyModel.model";
import ScheduleModel from "../../../../model/models/service/schedule/schedule.model";
import MessageModel from "../../../../model/models/service/chat/messag.model";
import RequestPropertyModel from "../../../../model/models/propertyModel/requestProperty.model";
import FeedBackModel from "../../../../model/models/cms/faq/feedback.model";
import PropertyModel from "../../../../model/models/propertyModel/Property.model";
import WishlistPostModel from "../../../../model/models/propertyModel/WishlistPostModel.model";
import MemberModel from "../../../../model/models/usersManagmentModel/member.model";
import MemberSubscriptionModel from "../../../../model/models/usersManagmentModel/memberSubscription.model";
import PropertyTypeModel from "../../../../model/models/propertyModel/propertyTypeModel/PropertyType.model";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../constants/message";
import SubscriptionModel from "../../../../model/models/subscriptionModel/subscription.model";
import { advancedFilterPaginate } from "../../../../services/common/paginate.service";
import { CYCLES_FOR_SUBSCRIPTION, SUBSCRIPTION_STATUS } from "../../../../constants/status/status";

// export const dashboardCount = async (req: Request, res: Response): Promise<any> => {
// 	const userDetails = await getDetailsByEmail(req.user.email);// Replace with req.user._id or your user ID variable
// 	console.log("userDetails", userDetails?.role);
// 	try {
// 		if (userDetails?.role === ROLES.tenant) {
// 			const totalPost = await PropatyPostModel.countDocuments({ tenant_id: userDetails._id });
// 			const totalPropertySaved = await WishlistPropertyModel.countDocuments({ user_object_id: userDetails._id });
// 			const totalScheduled = await ScheduleModel.countDocuments({ visitor_id: userDetails._id, receiver_id: { $in: [userDetails._id] } });
// 			const totalNewMessages = await MessageModel.countDocuments({ receiver: userDetails._id });
// 			const totalPropertyRequests = await RequestPropertyModel.countDocuments({ requested_by: userDetails._id });
// 			const totalQueryFeedback = await FeedBackModel.countDocuments({ member_id: userDetails._id });
// 			console.log("totalQueryFeedback", totalQueryFeedback);
// 			console.log("totalPost", totalPost);
// 			console.log("totalPropertySaved", totalPropertySaved);
// 			console.log("totalScheduled", totalScheduled);
// 			console.log("totalNewMessages", totalNewMessages);
// 			console.log("totalPropertyRequests", totalPropertyRequests);

// 		} else if (userDetails?.role === ROLES.landlord || userDetails?.role === ROLES.property_manager) {
// 			const totalPostSaved = await WishlistPostModel.countDocuments({ user_object_id: userDetails._id });
// 			const totalMyProperty = await PropertyModel.countDocuments({ created_by: userDetails._id });
// 			const totalScheduled = await ScheduleModel.countDocuments({ visitor_id: userDetails._id, receiver_id: { $in: [userDetails._id] } });
// 			const totalNewMessages = await MessageModel.countDocuments({ receiver: userDetails._id });
// 			const totalPostRequests = await RequestPropertyModel.countDocuments({ requested_by: userDetails._id });
// 			const totalQueryFeedback = await FeedBackModel.countDocuments({ member_id: userDetails._id });
// 			const totalPropertyRequestsReceived = await RequestPropertyModel.aggregate([
// 				{
// 					$match: { requested_by: userDetails._id }
// 				},
// 				{
// 					$lookup: {
// 						from: 'properties',
// 						localField: 'property_object_id',
// 						foreignField: '_id',
// 						as: 'property_object_id'
// 					}
// 				},
// 				{
// 					$count: "total"
// 				}
// 			]);

// 			console.log("totalPostSaved", totalPostSaved);
// 			console.log("totalMyProperty", totalMyProperty);
// 			console.log("totalScheduled", totalScheduled);
// 			console.log("totalNewMessages", totalNewMessages);
// 			console.log("totalPostRequests", totalPostRequests);
// 			console.log("totalQueryFeedback", totalQueryFeedback);
// 			console.log("totalPropertyRequestsReceived", totalPropertyRequestsReceived[0]?.total);

// 		} else if (userDetails?.role === ROLES.admin || userDetails?.role === ROLES.super_admin) {
// 			const totalPostSaved = await WishlistPostModel.countDocuments({ user_object_id: userDetails._id });
// 			const totalMyProperty = await PropertyModel.countDocuments({ created_by: userDetails._id });
// 			const totalScheduled = await ScheduleModel.countDocuments({ visitor_id: userDetails._id, receiver_id: { $in: [userDetails._id] } });
// 			const totalNewMessages = await MessageModel.countDocuments({ receiver: userDetails._id });
// 			const totalPostRequests = await RequestPropertyModel.countDocuments({ requested_by: userDetails._id });
// 			const totalQueryFeedback = await FeedBackModel.countDocuments({ member_id: userDetails._id });
// 			const totalPropertyRequestsReceived = await RequestPropertyModel.aggregate([
// 				{
// 					$match: { requested_by: userDetails._id }
// 				},
// 				{
// 					$lookup: {
// 						from: 'properties',
// 						localField: 'property_object_id',
// 						foreignField: '_id',
// 						as: 'property_object_id'
// 					}
// 				},
// 				{
// 					$count: "total"
// 				}
// 			]);

// 			console.log("totalPostSaved", totalPostSaved);
// 			console.log("totalMyProperty", totalMyProperty);
// 			console.log("totalScheduled", totalScheduled);
// 			console.log("totalNewMessages", totalNewMessages);
// 			console.log("totalPostRequests", totalPostRequests);
// 			console.log("totalQueryFeedback", totalQueryFeedback);
// 			console.log("totalPropertyRequestsReceived", totalPropertyRequestsReceived[0]?.total);
// 		}
// 	} catch (error) {
// 		console.error("Error fetching chat users:", error);
// 		return res.status(500).json({
// 			success: false,
// 			message: "Internal server error"
// 		});
// 	}
// };

export const dashboardCount = async (req: Request, res: Response): Promise<any> => {
	try {
		const userDetails = await getDetailsByEmail(req.user.email);
		if (!userDetails) {
			return res.status(404).json({
				success: false,
				message: "User not found"
			});
		}

		const userId = userDetails._id;
		const role = userDetails.role;
		let result: any = {};

		// ===================== TENANT ======================
		if (role === ROLES.tenant) {
			result.totalPost = await PropatyPostModel.countDocuments({ tenant_id: userId });

			result.totalPropertySaved = await WishlistPropertyModel.countDocuments({
				user_object_id: userId
			});

			result.totalScheduled = await ScheduleModel.countDocuments({
				visitor_id: userId,
				receiver_id: { $in: [userId] }
			});

			result.totalNewMessages = await MessageModel.countDocuments({
				receiver: userId
			});

			result.totalPropertyRequests = await RequestPropertyModel.countDocuments({
				requested_by: userId
			});

			result.totalQueryFeedback = await FeedBackModel.countDocuments({
				member_id: userId
			});
		}

		// ================= LANDLORD / PROPERTY MANAGER / ADMIN =================
		else if (
			role === ROLES.landlord ||
			role === ROLES.property_manager
		) {
			result.totalPostSaved = await WishlistPostModel.countDocuments({
				user_object_id: userId
			});

			result.totalMyProperty = await PropertyModel.countDocuments({
				created_by: userId
			});

			result.totalScheduled = await ScheduleModel.countDocuments({
				visitor_id: userId,
				receiver_id: { $in: [userId] }
			});

			result.totalNewMessages = await MessageModel.countDocuments({
				receiver: userId
			});

			result.totalPostRequests = await RequestPropertyModel.countDocuments({
				requested_by: userId
			});

			result.totalQueryFeedback = await FeedBackModel.countDocuments({
				member_id: userId
			});

			//  FIXED: GET PROPERTY REQUESTS RECEIVED
			const receivedResult = await RequestPropertyModel.aggregate([
				{
					$lookup: {
						from: "properties",
						localField: "property_object_id",
						foreignField: "_id",
						as: "property"
					}
				},
				{ $unwind: "$property" },
				{
					$match: {
						"property.created_by": userId
					}
				},
				{
					$count: "total"
				}
			]);
			result.totalPropertyRequestsReceived = receivedResult[0]?.total || 0;

		} else if (role === ROLES.admin || role === ROLES.super_admin) {
			result.totalPostSaved = await MemberModel.countDocuments();
			result.totalMyProperty = await PropertyModel.countDocuments({ status: { $ne: "DRAFT" } });
			result.totalScheduled = await ScheduleModel.countDocuments();
			result.totalNewMessages = await MessageModel.countDocuments();
			result.totalPostRequests = await RequestPropertyModel.countDocuments();
			result.totalMemberSubscription = await MemberSubscriptionModel.countDocuments();

			// result.totalQueryFeedback = await FeedBackModel.countDocuments({
			// 	member_id: userId
			// });

		}

		// ============================ RESPONSE ============================
		return res.status(200).json({
			success: true,
			message: "Dashboard summary fetched successfully",
			data: result
		});

	} catch (error) {
		console.error("Error in dashboardCount:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error",
			error
		});
	}
};

export const PropertyCountTypeWise = async (req: Request, res: Response): Promise<any> => {
	let result: any = {};
	if (req.user.role !== ROLES.admin && req.user.role !== ROLES.super_admin) {
		result = await PropertyModel.aggregate([
			// { is_deleted: false }
			// {
			// 	$match: {
			// 		is_deleted: false
			// 	}
			// },
			{
				$group: {
					_id: "$property_details.basic.property_type_id",
					count: { $sum: 1 }
				}
			},

			// Populate property_type_id
			{
				$lookup: {
					from: "property_types",          // <-- your collection name
					localField: "_id",
					foreignField: "_id",
					as: "property_type"
				}
			},
			{
				$unwind: {
					path: "$property_type",
					// preserveNullAndEmptyArrays: true
				}
			},
			{
				$project: {
					_id: "$property_type._id",
					name: "$property_type.name",
					slug: "$property_type.slug",
					is_active: "$property_type.is_active",
					img: "$property_type.img",
					count: 1,
				}
			}
		]);
	} else {
		result = await PropertyTypeModel.aggregate([
			{
				$match: {
					is_deleted: false
				}
			},
			{
				$lookup: {
					from: "properties",   // <-- PropertyModel collection
					localField: "_id",
					foreignField: "property_details.basic.property_type_id",
					as: "properties"
				}
			},
			{
				$addFields: {
					count: { $size: "$properties" }
				}
			},
			{
				$project: {
					properties: 0,  // remove the raw array
					__v: 0
				}
			}
		]);
	}
	return res.status(StatusCodes.OK).json({
		message: MESSAGE.get.succ,
		result: result
	});
};

// *****************************************************************************************************
export const subscriberList = async (req: Request, res: Response): Promise<any> => {
	let { page, limit } = req.params;

	const payload = {
		page: page,
		limit: limit
	};
	try {
		const userSubscriberList = await SubscriptionModel.find().sort({ _id: -1 }).lean();
		const result = await advancedFilterPaginate(userSubscriberList, payload);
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
		console.error("Error in PropertyCount:", error);
		return res.status(500).json({
			success: false,
			message: "Internal server error",
			error
		});
	}
}
// ***********************************************************************************************
interface PlanAnalysisQuery {
	startDate?: string;
	endDate?: string;
	planId?: string;
}


export const planDataAnalysis = async (req: Request, res: Response): Promise<any> => {
	try {
		const currentDate = new Date();
		const currentYear = currentDate.getFullYear();

		// Get current month first and last date
		const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
		const lastDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
		firstDayOfMonth.setHours(0, 0, 0, 0);
		lastDayOfMonth.setHours(23, 59, 59, 999);

		// Get first and last day of current year
		const firstDayOfYear = new Date(currentYear, 0, 1);
		const lastDayOfYear = new Date(currentYear, 11, 31);
		firstDayOfYear.setHours(0, 0, 0, 0);
		lastDayOfYear.setHours(23, 59, 59, 999);

		// Parallel execution of all queries
		const [
			totalApproved,
			totalPending,
			totalRejected,
			currentMonthPending,
			currentMonthApproved,
			monthlyRevenue,
			planPerformance,
			monthlySubscriptions,
			planRetention,
			revenueByPlanMonthly,
			averageRevenuePerUser,
			topPerformingPlans,
			churnRate
		] = await Promise.all([
			// Total approved subscriptions
			MemberSubscriptionModel.countDocuments({
				status: SUBSCRIPTION_STATUS.approved
			}),

			// Total pending subscriptions
			MemberSubscriptionModel.countDocuments({
				status: SUBSCRIPTION_STATUS.pending
			}),

			// Total rejected subscriptions
			MemberSubscriptionModel.countDocuments({
				status: SUBSCRIPTION_STATUS.rejected
			}),

			// Current month pending
			MemberSubscriptionModel.countDocuments({
				status: SUBSCRIPTION_STATUS.pending,
				createdAt: { $gte: firstDayOfMonth, $lte: lastDayOfMonth }
			}),

			// Current month approved
			MemberSubscriptionModel.countDocuments({
				status: SUBSCRIPTION_STATUS.approved,
				createdAt: { $gte: firstDayOfMonth, $lte: lastDayOfMonth }
			}),

			// Monthly Revenue Analytics for current year
			MemberSubscriptionModel.aggregate([
				{
					$match: {
						status: SUBSCRIPTION_STATUS.approved,
						createdAt: { $gte: firstDayOfYear, $lte: lastDayOfYear }
					}
				},
				{
					$group: {
						_id: {
							month: { $month: "$createdAt" },
							year: { $year: "$createdAt" }
						},
						totalRevenue: { $sum: { $ifNull: ["$amount", 0] } },
						subscriptionCount: { $sum: 1 },
						averageRevenue: { $avg: { $ifNull: ["$amount", 0] } },
						maxRevenue: { $max: { $ifNull: ["$amount", 0] } },
						minRevenue: { $min: { $ifNull: ["$amount", 0] } }
					}
				},
				{
					$sort: { "_id.month": 1 }
				}
			]),

			// Plan Performance Metrics
			MemberSubscriptionModel.aggregate([
				{
					$match: {
						status: SUBSCRIPTION_STATUS.approved,
						createdAt: { $gte: firstDayOfYear, $lte: lastDayOfYear }
					}
				},
				{
					$group: {
						_id: {
							planId: "$planId",
							planName: "$planName",
							month: { $month: "$createdAt" }
						},
						totalSubscriptions: { $sum: 1 },
						totalRevenue: { $sum: { $ifNull: ["$amount", 0] } },
						averageRevenue: { $avg: { $ifNull: ["$amount", 0] } }
					}
				},
				{
					$sort: {
						"_id.month": 1,
						"totalRevenue": -1
					}
				}
			]),

			// Monthly Subscription Trends
			MemberSubscriptionModel.aggregate([
				{
					$match: {
						createdAt: { $gte: firstDayOfYear, $lte: lastDayOfYear }
					}
				},
				{
					$group: {
						_id: {
							month: { $month: "$createdAt" },
							status: "$status"
						},
						count: { $sum: 1 }
					}
				},
				{
					$sort: { "_id.month": 1 }
				}
			]),

			// Plan Retention Rate (Subscribers who renewed/continued)
			MemberSubscriptionModel.aggregate([
				{
					$match: {
						status: SUBSCRIPTION_STATUS.approved,
						createdAt: { $gte: firstDayOfYear, $lte: lastDayOfYear }
					}
				},
				{
					$group: {
						_id: "$planId",
						planName: { $first: "$planName" },
						totalSubscribers: { $sum: 1 },
						uniqueUsers: { $addToSet: "$userId" }
					}
				},
				{
					$project: {
						planId: "$_id",
						planName: 1,
						totalSubscribers: 1,
						uniqueSubscribers: { $size: "$uniqueUsers" },
						retentionRate: {
							$multiply: [
								{ $divide: [{ $size: "$uniqueUsers" }, "$totalSubscribers"] },
								100
							]
						}
					}
				}
			]),

			// Revenue by Plan - Monthly Breakdown
			MemberSubscriptionModel.aggregate([
				{
					$match: {
						status: SUBSCRIPTION_STATUS.approved,
						createdAt: { $gte: firstDayOfYear, $lte: lastDayOfYear }
					}
				},
				{
					$group: {
						_id: {
							planId: "$planId",
							planName: "$planName",
							month: { $month: "$createdAt" }
						},
						revenue: { $sum: { $ifNull: ["$amount", 0] } },
						subscribers: { $sum: 1 }
					}
				},
				{
					$group: {
						_id: "$_id.planId",
						planName: { $first: "$_id.planName" },
						monthlyData: {
							$push: {
								month: "$_id.month",
								revenue: "$revenue",
								subscribers: "$subscribers"
							}
						},
						totalYearlyRevenue: { $sum: "$revenue" },
						totalYearlySubscribers: { $sum: "$subscribers" }
					}
				},
				{
					$sort: { totalYearlyRevenue: -1 }
				}
			]),

			// Average Revenue Per User (ARPU)
			MemberSubscriptionModel.aggregate([
				{
					$match: {
						status: SUBSCRIPTION_STATUS.approved,
						createdAt: { $gte: firstDayOfYear, $lte: lastDayOfYear }
					}
				},
				{
					$group: {
						_id: {
							month: { $month: "$createdAt" },
							userId: "$userId"
						},
						userTotalRevenue: { $sum: { $ifNull: ["$amount", 0] } }
					}
				},
				{
					$group: {
						_id: "$_id.month",
						totalRevenue: { $sum: "$userTotalRevenue" },
						uniqueUsers: { $sum: 1 },
						arpu: { $avg: "$userTotalRevenue" }
					}
				},
				{
					$sort: { "_id": 1 }
				}
			]),

			// Top Performing Plans
			MemberSubscriptionModel.aggregate([
				{
					$match: {
						status: SUBSCRIPTION_STATUS.approved,
						createdAt: { $gte: firstDayOfYear, $lte: lastDayOfYear }
					}
				},
				{
					$group: {
						_id: "$planId",
						planName: { $first: "$planName" },
						totalRevenue: { $sum: { $ifNull: ["$amount", 0] } },
						totalSubscribers: { $sum: 1 },
						averageSubscriptionValue: { $avg: { $ifNull: ["$amount", 0] } }
					}
				},
				{
					$project: {
						planId: "$_id",
						planName: 1,
						totalRevenue: 1,
						totalSubscribers: 1,
						averageSubscriptionValue: 1,
						performanceScore: {
							$multiply: [
								{ $divide: ["$totalRevenue", { $max: ["$totalRevenue", 1] }] },
								100
							]
						}
					}
				},
				{
					$sort: { totalRevenue: -1 }
				},
				{
					$limit: 5
				}
			]),

			// Churn Rate Calculation (assuming you have endDate or cancellationDate)
			MemberSubscriptionModel.aggregate([
				{
					$match: {
						createdAt: { $gte: firstDayOfYear, $lte: lastDayOfYear }
					}
				},
				{
					$facet: {
						totalActive: [
							{ $match: { status: SUBSCRIPTION_STATUS.approved } },
							{ $count: "count" }
						],
						totalCancelled: [
							{ $match: { status: SUBSCRIPTION_STATUS.cancelled } },
							{ $count: "count" }
						],
						monthlyChurn: [
							{
								$match: {
									status: SUBSCRIPTION_STATUS.cancelled,
									cancelledAt: { $exists: true }
								}
							},
							{
								$group: {
									_id: { month: { $month: "$cancelledAt" } },
									cancelledCount: { $sum: 1 }
								}
							}
						]
					}
				}
			])
		]);

		// Calculate month names and organize monthly data
		const monthNames = [
			"January", "February", "March", "April", "May", "June",
			"July", "August", "September", "October", "November", "December"
		];

		// Process monthly revenue data
		const monthlyRevenueData = monthNames.map((month, index) => {
			const monthData = monthlyRevenue.find(m => m._id.month === index + 1);
			return {
				month: month,
				monthNumber: index + 1,
				totalRevenue: monthData?.totalRevenue || 0,
				subscriptionCount: monthData?.subscriptionCount || 0,
				averageRevenue: monthData?.averageRevenue || 0,
				maxRevenue: monthData?.maxRevenue || 0,
				minRevenue: monthData?.minRevenue || 0,
				growthRate: index > 0 ? calculateGrowthRate(
					monthlyRevenue.find(m => m._id.month === index)?.totalRevenue || 0,
					monthData?.totalRevenue || 0
				) : 0
			};
		});

		// Process plan performance data
		const planPerformanceData = planPerformance.reduce((acc: any, curr) => {
			const planId = curr._id.planId;
			if (!acc[planId]) {
				acc[planId] = {
					planId: planId,
					planName: curr._id.planName,
					monthlyData: [],
					totalYearlyRevenue: 0,
					totalYearlySubscriptions: 0
				};
			}
			acc[planId].monthlyData.push({
				month: monthNames[curr._id.month - 1],
				monthNumber: curr._id.month,
				subscriptions: curr.totalSubscriptions,
				revenue: curr.totalRevenue,
				averageRevenue: curr.averageRevenue
			});
			acc[planId].totalYearlyRevenue += curr.totalRevenue;
			acc[planId].totalYearlySubscriptions += curr.totalSubscriptions;
			return acc;
		}, {});

		// Calculate churn rate
		const totalActiveCount = churnRate[0]?.totalActive[0]?.count || 0;
		const totalCancelledCount = churnRate[0]?.totalCancelled[0]?.count || 0;
		const overallChurnRate = totalActiveCount > 0
			? ((totalCancelledCount / totalActiveCount) * 100).toFixed(2)
			: 0;

		// Prepare response
		const analysisData = {
			summary: {
				totalApprovedSubscriptions: totalApproved,
				totalPendingSubscriptions: totalPending,
				totalRejectedSubscriptions: totalRejected,
				totalActiveSubscriptions: totalApproved,
				currentMonthNewPending: currentMonthPending,
				currentMonthNewApproved: currentMonthApproved,
				currentMonthConversionRate: currentMonthPending > 0
					? ((currentMonthApproved / (currentMonthPending + currentMonthApproved)) * 100).toFixed(2)
					: 0
			},
			revenueAnalytics: {
				currentYear: currentYear,
				totalYearlyRevenue: monthlyRevenueData.reduce((sum, month) => sum + month.totalRevenue, 0),
				averageMonthlyRevenue: (monthlyRevenueData.reduce((sum, month) => sum + month.totalRevenue, 0) / 12).toFixed(2),
				highestRevenueMonth: monthlyRevenueData.reduce((max, month) => month.totalRevenue > max.totalRevenue ? month : max, monthlyRevenueData[0]),
				lowestRevenueMonth: monthlyRevenueData.reduce((min, month) => month.totalRevenue < min.totalRevenue ? month : min, monthlyRevenueData[0]),
				monthlyBreakdown: monthlyRevenueData,
				arpuTrend: averageRevenuePerUser.map(item => ({
					month: monthNames[item._id - 1],
					monthNumber: item._id,
					arpu: item.arpu.toFixed(2),
					totalRevenue: item.totalRevenue,
					uniqueUsers: item.uniqueUsers
				}))
			},
			planPerformance: {
				topPerformingPlans: topPerformingPlans,
				planRetention: planRetention.map(plan => ({
					planId: plan.planId,
					planName: plan.planName,
					totalSubscribers: plan.totalSubscribers,
					uniqueSubscribers: plan.uniqueSubscribers,
					retentionRate: `${plan.retentionRate.toFixed(2)}%`
				})),
				planWiseMonthlyBreakdown: Object.values(planPerformanceData),
				revenueByPlanMonthly: revenueByPlanMonthly
			},
			subscriptionTrends: {
				monthlyTrends: monthNames.map((month, index) => {
					const approved = monthlySubscriptions.find(m => m._id.month === index + 1 && m._id.status === SUBSCRIPTION_STATUS.approved)?.count || 0;
					const pending = monthlySubscriptions.find(m => m._id.month === index + 1 && m._id.status === SUBSCRIPTION_STATUS.pending)?.count || 0;
					const rejected = monthlySubscriptions.find(m => m._id.month === index + 1 && m._id.status === SUBSCRIPTION_STATUS.rejected)?.count || 0;
					return {
						month: month,
						monthNumber: index + 1,
						approved,
						pending,
						rejected,
						total: approved + pending + rejected
					};
				}),
				churnRate: {
					overall: `${overallChurnRate}%`,
					totalActive: totalActiveCount,
					totalCancelled: totalCancelledCount,
					monthlyBreakdown: (churnRate[0]?.monthlyChurn || []).map((churn: any) => ({
						month: monthNames[churn._id.month - 1],
						cancelledCount: churn.cancelledCount
					}))
				}
			},
			insights: generateInsights(monthlyRevenueData, topPerformingPlans, overallChurnRate as number),
			metadata: {
				analyzedAt: new Date(),
				year: currentYear,
				dataSource: "MemberSubscriptionModel",
				statusFilter: SUBSCRIPTION_STATUS.approved
			}
		};

		return res.status(200).json({
			status: true,
			message: "Plan data analysis with revenue analytics retrieved successfully",
			data: analysisData
		});

	} catch (error: any) {
		console.error('Error in planDataAnalysis:', error);
		return res.status(500).json({
			status: false,
			message: "Failed to retrieve plan data analysis",
			error: process.env.NODE_ENV === 'development' ? error.message : undefined
		});
	}
};

// Helper function to calculate growth rate
function calculateGrowthRate(previous: number, current: number): number {
	if (previous === 0) return current > 0 ? 100 : 0;
	return Number((((current - previous) / previous) * 100).toFixed(2));
}

// Helper function to generate insights
function generateInsights(monthlyRevenueData: any[], topPerformingPlans: any[], churnRate: number): any {
	const insights = [];

	// Revenue insights
	const totalRevenue = monthlyRevenueData.reduce((sum, month) => sum + month.totalRevenue, 0);
	const avgMonthlyRevenue = totalRevenue / 12;
	const bestMonth = monthlyRevenueData.reduce((max, month) => month.totalRevenue > max.totalRevenue ? month : max, monthlyRevenueData[0]);
	const worstMonth = monthlyRevenueData.reduce((min, month) => month.totalRevenue < min.totalRevenue ? month : min, monthlyRevenueData[0]);

	insights.push({
		type: "REVENUE",
		title: "Revenue Performance",
		description: `Total revenue for ${new Date().getFullYear()} is $${totalRevenue.toLocaleString()} with average monthly revenue of $${avgMonthlyRevenue.toFixed(2)}`,
		keyFindings: [
			`Best performing month: ${bestMonth.month} with $${bestMonth.totalRevenue.toLocaleString()}`,
			`Lowest performing month: ${worstMonth.month} with $${worstMonth.totalRevenue.toLocaleString()}`,
			`Revenue range: $${worstMonth.totalRevenue.toLocaleString()} - $${bestMonth.totalRevenue.toLocaleString()}`
		]
	});

	// Plan performance insights
	if (topPerformingPlans.length > 0) {
		const topPlan = topPerformingPlans[0];
		insights.push({
			type: "PLAN_PERFORMANCE",
			title: "Top Performing Plans",
			description: `${topPlan.planName} is the highest revenue generating plan`,
			keyFindings: [
				`${topPlan.planName}: $${topPlan.totalRevenue.toLocaleString()} revenue from ${topPlan.totalSubscribers} subscribers`,
				topPerformingPlans[1] ? `${topPerformingPlans[1].planName}: $${topPerformingPlans[1].totalRevenue.toLocaleString()} revenue` : '',
				`Average subscription value: $${topPlan.averageSubscriptionValue.toFixed(2)}`
			].filter(Boolean)
		});
	}

	// Churn insights
	insights.push({
		type: "RETENTION",
		title: "Customer Retention",
		description: `Current churn rate is ${churnRate}%`,
		keyFindings: [
			churnRate < 5 ? "Excellent retention rate! Churn is below 5%" :
				churnRate < 10 ? "Good retention rate, but room for improvement" :
					"High churn rate detected. Consider retention strategies",
			`Need to focus on reducing churn to increase LTV`
		]
	});

	// Growth insights
	const growthMonths = monthlyRevenueData.filter(month => month.growthRate > 0);
	const decliningMonths = monthlyRevenueData.filter(month => month.growthRate < 0);

	insights.push({
		type: "GROWTH",
		title: "Growth Analysis",
		description: `${growthMonths.length} months showed positive growth`,
		keyFindings: [
			`Positive growth in ${growthMonths.length} months`,
			`Declining revenue in ${decliningMonths.length} months`,
			growthMonths.length > decliningMonths.length ?
				"Overall positive growth trend" :
				"Overall declining trend - investigate causes"
		]
	});

	return insights;
}

// ***************************************************************************************


// ***************************************************************************************

// // graph data chart
// const analytics = [
// 	{
// 		_id: 1,
// 		icon: "NotePlus",
// 		title: "Monthly Recurring Revenue",
// 		numeric: "$45,678",
// 		tanure: "month",
// 		growth: 12.5
// 	},
// 	{
// 		_id: 2,
// 		icon: "Connector",
// 		title: "New Subscribers",
// 		numeric: "234",
// 		tanure: "month",
// 		growth: 6
// 	},
// 	{
// 		_id: 3,
// 		icon: "Heart",
// 		title: "Churn Rate",
// 		numeric: "2.4%",
// 		tanure: "month",
// 		growth: 6
// 	},
// 	{
// 		_id: 4,
// 		icon: "NotePlus",
// 		title: "Average Revenue Per User",
// 		numeric: "$67.89",
// 		tanure: "month",
// 		growth: 12.5
// 	}, {
// 		_id: 5,
// 		icon: "Connector",
// 		title: "Active Subscriptions",
// 		numeric: "1,180",
// 		tanure: "month",
// 		growth: 6
// 	},
// 	{
// 		_id: 6,
// 		icon: "Heart",
// 		title: "Conversion Rate",
// 		numeric: "23.5%",
// 		tanure: "month",
// 		growth: 6
// 	}
// ]

// // find all subscription plan list and make a plan_revenue
// plan_revenue: {
// 	basic: { total_val: 20, contrebution : 20 },
// 	standrd: { total_val: 30, contrebution : 30 },
// 	pro: { total_val: 50, contrebution : 50 },
// }

// // graph data chart each subscription plan wie
// const yearlyChartData = [
// 	{ month: "January", basic: 186, standard: 80, pro: 67 },
// 	{ month: "February", basic: 305, standard: 200, pro: 102 },
// 	{ month: "March", basic: 237, standard: 120, pro: 81 },
// 	{ month: "April", basic: 186, standard: 80, pro: 67 },
// 	{ month: "May", basic: 305, standard: 200, pro: 102 },
// 	{ month: "June", basic: 237, standard: 120, pro: 81 },
// 	{ month: "July", basic: 186, standard: 80, pro: 67 },
// 	{ month: "August", basic: 305, standard: 200, pro: 102 },
// 	{ month: "September", basic: 237, standard: 120, pro: 81 },
// 	{ month: "October", basic: 186, standard: 80, pro: 67 },
// 	{ month: "November", basic: 305, standard: 200, pro: 102 },
// 	{ month: "December", basic: 237, standard: 120, pro: 81 },
// ]


// // as par total 100$ calculation
// find all subscription plan list and make a plan_revenue: {
// 	basic: { total_val: 20, contrebution : 20 },
// 	standrd: { total_val: 30, contrebution : 30 },
// 	pro: { total_val: 50, contrebution : 50 },
// }

// // Plan Performance count
// total basic plain in price
// total Standardplain in price
// total Proplain in price
 
// make the sum of all plans 
// and also send the parcentage 