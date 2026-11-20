import { PutObjectCommand } from "@aws-sdk/client-s3";
import { randomUUID } from "crypto";
import { bucketName, s3Client, s3Url } from "../../config/aws.config";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getMimeType } from "../../utils/mime.util";
// import { getFileExtension } from "../../utils/helper";
// import { getSignedUrl } from "@aws-sdk/s3-request-presigner";


// export const uploadImageToS3Service = async (key: string, fileName: string, thumbnailBuffer: Buffer) => {
// 	const keyName = `${key}/${fileName}`;
// 	// const fileExtension = await getFileExtension(fileName);
// 	const command = new PutObjectCommand({
// 		Bucket: bucketName,
// 		Key: keyName,
// 		Body: thumbnailBuffer,
// 		ACL: "public-read",
// 	});

// 	try {
// 		console.log("command:", command);

// 		const response = await s3Client.send(command);
// 		console.log("s3 response:::--", response);

// 		if (response) {
// 			return `${s3Url}/${keyName}`;
// 		}
// 		return null;
// 	} catch (err) {
// 		console.error(err);
// 	}
// };


interface UploadParams {
	folder: string;
	file: any;

	// file: {
	// 	originalname: string;
	// 	buffer: Buffer;
	// };
}
export const uploadImageToS3Service = async (folder: string, file: any) => {

	const fileName = file.originalname;
	const fileBuffer = file.buffer;
	const fileType = fileName.split('.').pop()?.toLowerCase();


	const extension = file.originalname.split(".").pop()!;
	const mimeType = await getMimeType(extension);

	// Date.now() alone collides when several files are uploaded in the same millisecond (Promise.all)
	const key = `${folder}/${Date.now()}-${randomUUID()}.${extension}`;

	const command = new PutObjectCommand({
		Bucket: bucketName,
		Key: key,
		Body: fileBuffer,
		ContentType: mimeType,
		ContentDisposition: "inline",   // CRITICAL
		CacheControl: "public, max-age=31536000",
		ACL: "public-read"
	});

	await s3Client.send(command);

	return `${s3Url}/${key}`;
};
