import multer from "multer";

const storage = multer.memoryStorage();
// Files are buffered in memory, so cap their size/count to keep one request from exhausting RAM
export const upload = multer({
	storage: storage,
	limits: { fileSize: 50 * 1024 * 1024, files: 11 }
});
