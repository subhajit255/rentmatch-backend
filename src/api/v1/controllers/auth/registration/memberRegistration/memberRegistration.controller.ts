import { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { MESSAGE } from "../../../../../../constants/message";
import service from "../../../../../../services";
import GroupOwnerModel from "../../../../../../model/models/usersManagmentModel/groupOwner.model";
import memberModel from "../../../../../../model/models/usersManagmentModel/member.model";
import MemberModel from "../../../../../../model/models/usersManagmentModel/member.model";
import { log } from "node:console";
import { ROLES } from "../../../../../../constants/roles/roles";

export const memberRegistration = async (req: Request, res: Response): Promise<any> => {
	// console.log("----------------------propweerty :", req.body);
	try {
		const company_details: any = req.body.role === ROLES?.property_manager ? req.body.company_details : {};
		// Destructure request body
		const {
			role,
			first_name,
			middle_name,
			last_name,
			user_name,
			password,
			email,
			gender,
			address_line_1,
			address_line_2,
			city,
			state,
			country,
			zip,
			contact_label,
			phone_number,
			phone_extension,
			date_of_birth,
			...rest
		} = req.body


		const emailExists = await memberModel.findOne({ email: email, is_verified: true });

		if (!emailExists) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom("Email is not verified!")
			});
		}

		// Validate required fields
		const requiredFields = [first_name, last_name, user_name, password, email, phone_number];
		if (requiredFields.some((field) => !field)) {
			return res.status(StatusCodes.BAD_REQUEST).json({
				message: MESSAGE.custom("All fields are required.")
			});
		}

		// Function to check for duplicates
		const isDuplicateValue = async (field: string, value: string) => {
			return (
				(await service.auth.isDuplicateValueCheckService(memberModel, field, value)) ||
				(await service.auth.isDuplicateValueCheckService(GroupOwnerModel, field, value))
			);
		};

		// Check for duplicates
		const duplicateFields = ["phone_number", "user_name"];
		for (const field of duplicateFields) {
			if (await isDuplicateValue(field, req.body[field])) {
				return res.status(StatusCodes.CONFLICT).json({
					message: MESSAGE.custom(`Duplicate ${field.replace("_", " ")}! ${req.body[field]} already exists!`)
				});
			}
		}
		let is_subscribe = true;
		// make is subscribe false for Property Manager and land lord
		if (role === ROLES.property_manager || role === ROLES.landlord) {
			is_subscribe = false;
		}
		let companyDetails = {};
		if (role === ROLES.property_manager) {
			companyDetails = {
				company_name: company_details?.company_name,
				company_address: company_details?.company_address,
				company_phone: company_details?.company_phone,
				company_email: company_details?.company_email,
				company_number: company_details?.company_number
			}
		}
		let isSubscribe = false;
		if (role === ROLES.property_manager || role === ROLES.admin) {
			isSubscribe = true;
		}
		// Create member data
		let member_id: string;
		let finalUserName = user_name;

		if (role === ROLES.tenant) {
			// Generate unique renter ID formatted as RM-<unique_id> (e.g. RM-4812)
			let uniqueRenterId = "";
			let isUnique = false;
			let attempts = 0;
			while (!isUnique && attempts < 25) {
				const randomSuffix = Math.floor(1000 + Math.random() * 9000);
				uniqueRenterId = `RM-${randomSuffix}`;
				const existingMember = await memberModel.findOne({
					$or: [{ member_id: uniqueRenterId }, { user_name: uniqueRenterId }]
				});
				if (!existingMember) {
					isUnique = true;
				}
				attempts++;
			}
			if (!isUnique) {
				uniqueRenterId = `RM-${Date.now().toString().slice(-4)}`;
			}
			member_id = uniqueRenterId;
			finalUserName = uniqueRenterId;
		} else {
			member_id = await service.common.generateId(memberModel, "M", "member_id", 6);
		}

		const memberData = {
			member_id,
			role,
			first_name,
			middle_name,
			last_name,
			user_name: finalUserName,
			password: await service.auth.hashPassword(password),
			email,
			gender,
			address_line_1,
			address_line_2,
			city,
			state,
			country,
			zip,
			contact_label,
			phone_number,
			phone_extension,
			date_of_birth,
			is_registered: true,
			is_subscribe: is_subscribe,
			company_details: companyDetails
		};
		// console.log("memberData", memberData);
		// new: true: Returns the updated document instead of the original document.
		// upsert: true: Creates a new document if no matching document is found.
		// runValidators: true: Applies schema validation rules during the update operation.
		// Create or update the member
		const memberInstance = await MemberModel.findOneAndUpdate(
			{ email: email, is_verified: true }, // Query to find the member
			memberData, // Data to update or create
			{ new: true, upsert: true, runValidators: true } // Options
		);

		return res.status(StatusCodes.CREATED).json({
			message: MESSAGE.custom("You are registered successfully"),
			result: memberInstance // Return relevant user info
		});
	} catch (error) {
		console.error("Registration error:", error); // Log the error for debugging
		return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
			message: MESSAGE.custom("Email verification failed!"),
			error
		});
	}
};
