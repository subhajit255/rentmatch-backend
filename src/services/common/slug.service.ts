
import slugify from "slugify";

export const makeSlug = (text: string) =>
	slugify(text, { lower: true, strict: true, trim: true, replacement: "_", remove: /[*+~.()'"!:@]/g });

export default makeSlug;


export const generateShortId = async (length: number) => {
	const chars = '0123456789';
	let result = '';
	for (let i = 0; i < length; i++) {
		result += chars.charAt(Math.floor(Math.random() * chars.length));
	}
	return result;
}