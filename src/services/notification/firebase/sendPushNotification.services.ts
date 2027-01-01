import fs from "fs";
import path from "path";
import admin, { ServiceAccount } from "firebase-admin";
import { Types } from "mongoose";
import DeviceTokenModel from "../../../model/models/usersManagmentModel/deviceToken.model";
import MemberModel from "../../../model/models/usersManagmentModel/member.model";
import GroupOwnerModel from "../../../model/models/usersManagmentModel/groupOwner.model";
import { DevicePlatform, DeviceUserModel } from "../../../@types/interfaces/deviceToken.interface";

const MULTICAST_CHUNK_SIZE = 500;

const INVALID_TOKEN_ERROR_CODES = new Set([
	"messaging/registration-token-not-registered",
	"messaging/invalid-registration-token",
	"messaging/invalid-argument"
]);

/**
 * Initialize Firebase Admin SDK safely (guards against hot-reload double init).
 * Prefers environment variables; falls back to local firebase-adminsdk.json if present.
 */
const initFirebaseAdmin = (): boolean => {
	if (admin.apps.length > 0) return true;

	const projectId = process.env.FIREBASE_PROJECT_ID;
	const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
	const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

	if (projectId && clientEmail && privateKey) {
		admin.initializeApp({
			credential: admin.credential.cert({
				projectId,
				clientEmail,
				privateKey
			})
		});
		return true;
	}

	const serviceAccountPath = path.join(__dirname, "firebase-adminsdk.json");
	if (fs.existsSync(serviceAccountPath)) {
		// eslint-disable-next-line @typescript-eslint/no-require-imports
		const serviceAccount = require(serviceAccountPath) as ServiceAccount;
		admin.initializeApp({
			credential: admin.credential.cert(serviceAccount)
		});
		return true;
	}

	console.warn(
		"[Firebase] Push notifications disabled: missing FIREBASE_PROJECT_ID/FIREBASE_CLIENT_EMAIL/FIREBASE_PRIVATE_KEY env vars and firebase-adminsdk.json."
	);
	return false;
};

const isFirebaseReady = initFirebaseAdmin();

export interface PushPayload {
	title: string;
	body: string;
	/** Custom key/value payload. FCM requires all values to be strings. */
	data?: Record<string, unknown>;
	/** Relative or absolute link opened on notification click (Web + mobile deep link). */
	clickUrl?: string;
	/** Optional image URL shown in rich notifications. */
	imageUrl?: string;
}

export interface PushSendSummary {
	successCount: number;
	failureCount: number;
	invalidTokensRemoved: number;
	skipped?: boolean;
}

const stringifyData = (data?: Record<string, unknown>, clickUrl?: string): Record<string, string> => {
	const result: Record<string, string> = {};
	if (data) {
		for (const [key, value] of Object.entries(data)) {
			if (value === undefined || value === null) continue;
			result[key] = typeof value === "string" ? value : JSON.stringify(value);
		}
	}
	if (clickUrl) {
		result.click_url = clickUrl;
	}
	return result;
};

const buildPlatformConfig = (payload: PushPayload) => {
	const data = stringifyData(payload.data, payload.clickUrl);

	return {
		notification: {
			title: payload.title,
			body: payload.body,
			...(payload.imageUrl ? { imageUrl: payload.imageUrl } : {})
		},
		data,
		// Web browsers / PWA
		webpush: {
			notification: {
				title: payload.title,
				body: payload.body,
				...(payload.imageUrl ? { image: payload.imageUrl } : {})
			},
			...(payload.clickUrl ? { fcmOptions: { link: payload.clickUrl } } : {})
		},
		// Android
		android: {
			priority: "high" as const,
			notification: {
				channelId: "default",
				sound: "default",
				clickAction: "FLUTTER_NOTIFICATION_CLICK",
				...(payload.imageUrl ? { imageUrl: payload.imageUrl } : {})
			}
		},
		// iOS (APNs)
		apns: {
			payload: {
				aps: {
					sound: "default",
					badge: 1
				}
			}
		}
	};
};

const chunkArray = <T>(items: T[], size: number): T[][] => {
	const chunks: T[][] = [];
	for (let i = 0; i < items.length; i += size) {
		chunks.push(items.slice(i, i + size));
	}
	return chunks;
};

const deactivateInvalidTokens = async (tokens: string[]): Promise<number> => {
	if (!tokens.length) return 0;
	const result = await DeviceTokenModel.updateMany(
		{ token: { $in: tokens } },
		{ $set: { is_active: false } }
	);
	return result.modifiedCount ?? 0;
};

/**
 * Register or refresh an FCM token for a user across Web, Android, or iOS.
 */
export const registerDeviceToken = async (params: {
	userId: Types.ObjectId | string;
	userModel?: DeviceUserModel;
	token: string;
	platform: DevicePlatform;
	deviceId?: string | null;
	deviceName?: string | null;
}) => {
	const cleanToken = params.token.trim();
	const userObjectId = new Types.ObjectId(String(params.userId));
	const userModel: DeviceUserModel = params.userModel ?? "members";

	// If deviceId is provided, deactivate any previous token belonging to the same user + device
	if (params.deviceId) {
		await DeviceTokenModel.updateMany(
			{
				user_id: userObjectId,
				device_id: params.deviceId,
				token: { $ne: cleanToken }
			},
			{ $set: { is_active: false } }
		);
	}

	return DeviceTokenModel.findOneAndUpdate(
		{ token: cleanToken },
		{
			$set: {
				user_id: userObjectId,
				user_model: userModel,
				token: cleanToken,
				platform: params.platform,
				device_id: params.deviceId ?? null,
				device_name: params.deviceName ?? null,
				is_active: true,
				last_used_at: new Date()
			}
		},
		{ new: true, upsert: true, setDefaultsOnInsert: true }
	).lean();
};

/**
 * Deactivate an FCM token (e.g. on logout).
 */
export const removeDeviceToken = async (params: {
	userId?: Types.ObjectId | string | null;
	token: string;
}) => {
	const filter: Record<string, unknown> = { token: params.token.trim() };
	if (params.userId) {
		filter.user_id = new Types.ObjectId(String(params.userId));
	}

	return DeviceTokenModel.findOneAndUpdate(
		filter,
		{ $set: { is_active: false } },
		{ new: true }
	).lean();
};

/**
 * Send a push notification to an array of FCM tokens (Web + Android + iOS).
 * Automatically chunks in batches of 500 and deactivates invalid/unregistered tokens.
 */
export const sendPushToTokens = async (
	tokens: string[],
	payload: PushPayload
): Promise<PushSendSummary> => {
	const uniqueTokens = Array.from(new Set(tokens.map((t) => t?.trim()).filter(Boolean)));

	if (!isFirebaseReady || uniqueTokens.length === 0) {
		return {
			successCount: 0,
			failureCount: 0,
			invalidTokensRemoved: 0,
			skipped: true
		};
	}

	const baseConfig = buildPlatformConfig(payload);
	const chunks = chunkArray(uniqueTokens, MULTICAST_CHUNK_SIZE);

	let successCount = 0;
	let failureCount = 0;
	const invalidTokens: string[] = [];

	for (const tokenChunk of chunks) {
		try {
			const response = await admin.messaging().sendEachForMulticast({
				...baseConfig,
				tokens: tokenChunk
			});

			successCount += response.successCount;
			failureCount += response.failureCount;

			response.responses.forEach((res, idx) => {
				if (!res.success && res.error?.code && INVALID_TOKEN_ERROR_CODES.has(res.error.code)) {
					invalidTokens.push(tokenChunk[idx]);
				}
			});
		} catch (error) {
			console.error("[Firebase] Multicast send error:", error);
			failureCount += tokenChunk.length;
		}
	}

	const invalidTokensRemoved = await deactivateInvalidTokens(invalidTokens);

	return {
		successCount,
		failureCount,
		invalidTokensRemoved
	};
};

/**
 * Send a push notification to all active devices (Web, Android, iOS) of one or more users.
 */
export const sendPushToUsers = async (
	userIds: Array<Types.ObjectId | string>,
	payload: PushPayload
): Promise<PushSendSummary> => {
	const validObjectIds = userIds
		.filter((id) => id && Types.ObjectId.isValid(String(id)))
		.map((id) => new Types.ObjectId(String(id)));

	if (!validObjectIds.length) {
		return {
			successCount: 0,
			failureCount: 0,
			invalidTokensRemoved: 0,
			skipped: true
		};
	}

	const [tokenDocs, memberDocs, groupOwnerDocs] = await Promise.all([
		DeviceTokenModel.find(
			{
				user_id: { $in: validObjectIds },
				is_active: true
			},
			{ token: 1 }
		).lean(),
		MemberModel.find(
			{
				_id: { $in: validObjectIds },
				fcm_token: { $nin: [null, ""] }
			},
			{ fcm_token: 1 }
		).lean(),
		GroupOwnerModel.find(
			{
				_id: { $in: validObjectIds },
				fcm_token: { $nin: [null, ""] }
			},
			{ fcm_token: 1 }
		).lean()
	]);

	const tokens = Array.from(
		new Set(
			[
				...tokenDocs.map((doc) => doc.token),
				...memberDocs.map((doc: any) => doc.fcm_token),
				...groupOwnerDocs.map((doc: any) => doc.fcm_token)
			].filter((t): t is string => Boolean(t && typeof t === "string"))
		)
	);
	return sendPushToTokens(tokens, payload);
};

/**
 * Send a push notification to a Firebase topic (e.g. "all_tenants").
 */
export const sendPushToTopic = async (
	topic: string,
	payload: PushPayload
): Promise<string | undefined> => {
	if (!isFirebaseReady || !topic?.trim()) return undefined;

	try {
		const baseConfig = buildPlatformConfig(payload);
		return await admin.messaging().send({
			...baseConfig,
			topic: topic.trim()
		});
	} catch (error) {
		console.error("[Firebase] Topic send error:", error);
		return undefined;
	}
};

/**
 * Backward-compatible single-token helper.
 * Prefer `sendPushToUsers` or `sendPushToTokens` for new code.
 */
export const sendPushNotification = async (
	token: string,
	message: PushPayload
): Promise<string | undefined> => {
	if (!isFirebaseReady || !token?.trim()) return undefined;

	try {
		const baseConfig = buildPlatformConfig(message);
		return await admin.messaging().send({
			...baseConfig,
			token: token.trim()
		});
	} catch (error) {
		const firebaseError = error as admin.FirebaseError;
		if (firebaseError?.code && INVALID_TOKEN_ERROR_CODES.has(firebaseError.code)) {
			await deactivateInvalidTokens([token.trim()]);
		} else {
			console.error("[Firebase] Error sending message:", firebaseError);
		}
		return undefined;
	}
};
