export const NODE_ENV: "PROD" | "DEV" | "LOCAL" | "LOCAL_ATLAS" = (process.env.NODE_ENV as any) || "LOCAL"; // Change to PROD or DEV or LOCAL_ATLAS as needed

// Credentials must be URL-encoded so characters like "@", ":" or "/" in a password don't break the URI.
// decodeURIComponent first so values already stored encoded (e.g. "%40") aren't double-encoded.
const encodeCredential = (value?: string) => encodeURIComponent(decodeURIComponent(value ?? ""));

export const MONGO_URI = {
	LOCAL:
		process.env.LOCAL_MONGODB_USERNAME && process.env.LOCAL_MONGODB_PASSWORD
			? `mongodb://${encodeCredential(process.env.LOCAL_MONGODB_USERNAME)}:${encodeCredential(process.env.LOCAL_MONGODB_PASSWORD)}@${process.env.LOCAL_MONGODB_LOCALHOST || process.env.LOCAL_MONGODB_HOST || "127.0.0.1"}:${process.env.LOCAL_MONGODB_PORT || 27017}/${process.env.LOCAL_MONGODB_DATABASE_NAME || "rentmatchDB"}?directConnection=true&authSource=${process.env.LOCAL_MONGODB_DATABASE_NAME || "rentmatchDB"}`
			: `mongodb://${process.env.LOCAL_MONGODB_LOCALHOST || process.env.LOCAL_MONGODB_HOST || "127.0.0.1"}:${process.env.LOCAL_MONGODB_PORT || 27017}/${process.env.LOCAL_MONGODB_DATABASE_NAME || "rentmatchDB"}?directConnection=true`,
	LOCAL_ATLAS: "",
	DEV: `mongodb://${encodeCredential(process.env.DEV_MONGODB_USERNAME)}:${encodeCredential(process.env.DEV_MONGODB_PASSWORD)}@${process.env.DEV_MONGODB_LOCALHOST}:${process.env.DEV_MONGODB_PORT}/${process.env.DEV_MONGODB_DATABASE_NAME}?authSource=${process.env.DEV_MONGODB_DATABASE_NAME}&directConnection=true`,
	PROD: `mongodb://${encodeCredential(process.env.PROD_MONGODB_USERNAME)}:${encodeCredential(process.env.PROD_MONGODB_PASSWORD)}@${process.env.PROD_MONGODB_LOCALHOST}:${process.env.PROD_MONGODB_PORT}/${process.env.PROD_MONGODB_DATABASE_NAME}?authSource=${process.env.PROD_MONGODB_DATABASE_NAME}&directConnection=true`
};

// Local, Devlopment and Production rentMatch Portal URL
export const localrentMatchUrl = "http://localhost:3000";
export const testrentMatchUrl = "";
export const devrentMatchUrl = "https://rentmatch-frontend.shyamfuture.in";
export const prodrentMatchUrl = "https://rentmatch.au/";

let emailLoginUrl: string = ""; //Has to change in Production and Test Production
if (String(NODE_ENV) === "PROD") {
	emailLoginUrl = `${prodrentMatchUrl}/`;
} else if (String(NODE_ENV) === "DEV") {
	emailLoginUrl = `${devrentMatchUrl}/`;
} else if (String(NODE_ENV) === "LOCAL") {
	emailLoginUrl = `${localrentMatchUrl}/`;
}
export { emailLoginUrl };

export const GREYHOUND_MANAGEMENT_PORTAL_LINK = emailLoginUrl;

export const mongoDump = {
	host: String(NODE_ENV) == "PROD" ? "127.0.0.1" : "localhost",
	port: 27017,
	database: "Greyhound_Management_Portal",
	outputDir: String(NODE_ENV) == "PROD" ? "" : __dirname + "../../../database_backup"
};

//Client Test Stripe Secret Key
export const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
export const JWT_SECRET = process.env.JWT_KEY;
