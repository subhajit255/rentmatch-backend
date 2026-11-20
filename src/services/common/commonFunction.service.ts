import { IGroupOwner } from "../../@types/interfaces/groupOwnerSchema.interface";
import { IMember } from "../../@types/interfaces/member.interface";
import { ROLES } from "../../constants/roles/roles";
import GroupOwnerModel from "../../model/models/usersManagmentModel/groupOwner.model";
import groupOwnerModel from "../../model/models/usersManagmentModel/groupOwner.model";
import MemberModel from "../../model/models/usersManagmentModel/member.model";
import memberModel from "../../model/models/usersManagmentModel/member.model";

type User = IGroupOwner | IMember | null;

export const findEmailToUserDetails = async (user_email: string, role: string): Promise<User> => {
	// findOne({ email: undefined }) matches an arbitrary document (e.g. for guest tokens)
	if (!user_email) return null;
	if (role === ROLES.landlord || role === ROLES.tenant || role === ROLES.property_manager || role === ROLES.guest || role === ROLES.member) {
		return await memberModel.findOne({ email: user_email }).sort({ _id: -1 }).lean();
	} else {
		return await groupOwnerModel.findOne({ email: user_email }).sort({ _id: -1 }).lean();
	}
};

export const findMemberFcmToken = async (): Promise<any> => {
	// if (role === ROLES.member) {
	const members = await memberModel.aggregate([
		{
			$match: {} // Match all documents
		},
		{
			$project: {
				devices_token: 1 // Include only the devices_token field
			}
		},
		{
			$match: {
				devices_token: { $ne: null, $exists: true } // Filter out null and non-existent tokens
			}
		}
	]);
	// Now `members` will only contain non-empty device tokens
	return members.map(member => member.devices_token);

}

export const getDetailsByEmail = async (email: string): Promise<User> => {
	if (!email) return null;
	try {
		let user: User | null = await GroupOwnerModel.findOne({ email: String(email) }, '-password').sort({ _id: -1 });
		if (!user) {
			user = await MemberModel.findOne({ email: String(email) }, '-password').sort({ _id: -1 });
		}
		return user;
	} catch (error) {
		return null;
	}
};

export const getDetailsById = async (userId: string): Promise<User> => {
	if (!userId) return null;
	try {
		let user: User | null = await GroupOwnerModel.findOne({ _id: userId }).sort({ _id: -1 });
		if (!user) {
			user = await MemberModel.findOne({ _id: userId }).sort({ _id: -1 });
		}
		return user;
	} catch (error) {
		return null;
	}
};

export const capitalizeString = async (inputString: string): Promise<string | null> => {
	if (!inputString) return '';
	return inputString.charAt(0).toUpperCase() + inputString.slice(1).toLowerCase();
}
