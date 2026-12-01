import sharp from "sharp";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB
const MAX_DIMENSION = 16000;
const MAX_PIXELS = 100_000_000;

const ALLOWED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "gif"]);

export type ImageScanResult =
	| {
			safe: true;
			sanitizedBuffer: Buffer;
			detectedFormat: string;
	  }
	| {
			safe: false;
			reason: string;
	  };

function detectMagicFormat(buf: Buffer): "jpeg" | "png" | "gif" | "webp" | null {
	if (buf.length < 12) return null;

	// JPEG: FF D8 FF
	if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
		return "jpeg";
	}

	// PNG: 89 50 4E 47 0D 0A 1A 0A
	if (
		buf[0] === 0x89 &&
		buf[1] === 0x50 &&
		buf[2] === 0x4e &&
		buf[3] === 0x47 &&
		buf[4] === 0x0d &&
		buf[5] === 0x0a &&
		buf[6] === 0x1a &&
		buf[7] === 0x0a
	) {
		return "png";
	}

	// GIF: GIF87a or GIF89a
	const header6 = buf.subarray(0, 6).toString("ascii");
	if (header6 === "GIF87a" || header6 === "GIF89a") {
		return "gif";
	}

	// WEBP: RIFF....WEBP
	const riff = buf.subarray(0, 4).toString("ascii");
	const webp = buf.subarray(8, 12).toString("ascii");
	if (riff === "RIFF" && webp === "WEBP") {
		return "webp";
	}

	return null;
}

function detectSuspiciousPayload(buf: Buffer): string | null {
	// Executable / binary signatures
	if (buf.length >= 4) {
		// Windows PE/EXE/DLL: MZ
		if (buf[0] === 0x4d && buf[1] === 0x5a) {
			return "Executable binary content detected";
		}
		// Linux ELF: 7F 45 4C 46
		if (buf[0] === 0x7f && buf[1] === 0x45 && buf[2] === 0x4c && buf[3] === 0x46) {
			return "ELF binary content detected";
		}
		// Mach-O / Java class
		if (buf[0] === 0xca && buf[1] === 0xfe && buf[2] === 0xba && buf[3] === 0xbe) {
			return "Binary executable content detected";
		}
		// ZIP / JAR / DOCX polyglot
		if (buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04) {
			return "Archive/ZIP content is not allowed as an image";
		}
		// PDF
		if (buf.subarray(0, 4).toString("ascii") === "%PDF") {
			return "PDF content is not allowed as an image";
		}
	}

	// Scan text/latin1 representation for embedded scripts, PHP shells, or malware test signatures
	const text = buf.toString("latin1").toLowerCase();

	const suspiciousPatterns: Array<{ pattern: RegExp; reason: string }> = [
		{ pattern: /<\?php|<\?=/i, reason: "Embedded PHP script detected" },
		{ pattern: /<script[\s>]|<\/script>/i, reason: "Embedded HTML/JavaScript <script> tag detected" },
		{ pattern: /<svg[\s>]|<iframe[\s>]/i, reason: "Embedded SVG/iframe markup detected" },
		{ pattern: /javascript\s*:|vbscript\s*:/i, reason: "Embedded script URI detected" },
		{ pattern: /\b(onerror|onload|onclick|onmouseover)\s*=/i, reason: "Embedded inline event handler script detected" },
		{ pattern: /\b(eval|exec|system|shell_exec|passthru|proc_open)\s*\(/i, reason: "Suspicious code execution payload detected" },
		{ pattern: /^#!\/(bin|usr\/bin)\//m, reason: "Shell script shebang detected" },
		{ pattern: /eicar-standard-antivirus-test-file/i, reason: "Malware test signature (EICAR) detected" },
	];

	for (const { pattern, reason } of suspiciousPatterns) {
		if (pattern.test(text)) {
			return reason;
		}
	}

	return null;
}

export async function scanAndSanitizeImage(file: {
	originalname?: string;
	buffer?: Buffer;
}): Promise<ImageScanResult> {
	try {
		if (!file?.buffer || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
			return { safe: false, reason: "Empty or unreadable image file" };
		}

		if (file.buffer.length > MAX_IMAGE_BYTES) {
			return { safe: false, reason: "Image exceeds maximum allowed size of 10MB" };
		}

		const ext = (file.originalname || "").split(".").pop()?.toLowerCase() || "";
		if (!ALLOWED_EXTENSIONS.has(ext)) {
			return {
				safe: false,
				reason: "Unsupported file extension. Only PNG, JPG, JPEG, WEBP, and GIF are allowed",
			};
		}

		const suspiciousReason = detectSuspiciousPayload(file.buffer);
		if (suspiciousReason) {
			return { safe: false, reason: suspiciousReason };
		}

		const magicFormat = detectMagicFormat(file.buffer);
		if (!magicFormat) {
			return {
				safe: false,
				reason: "File binary signature does not match a valid image format (possible spoofed file)",
			};
		}

		// Decode and re-encode via sharp to verify structural integrity and strip metadata/trailing payloads
		const instance = sharp(file.buffer, {
			failOn: "error",
			limitInputPixels: MAX_PIXELS,
		});

		const metadata = await instance.metadata();
		if (
			!metadata.width ||
			!metadata.height ||
			metadata.width > MAX_DIMENSION ||
			metadata.height > MAX_DIMENSION ||
			metadata.width * metadata.height > MAX_PIXELS
		) {
			return {
				safe: false,
				reason: "Image dimensions are invalid or exceed safe limits",
			};
		}

		let sanitizedBuffer: Buffer;
		if (magicFormat === "png") {
			sanitizedBuffer = await instance.png({ compressionLevel: 8 }).toBuffer();
		} else if (magicFormat === "webp") {
			sanitizedBuffer = await instance.webp({ quality: 90 }).toBuffer();
		} else if (magicFormat === "gif") {
			sanitizedBuffer = await sharp(file.buffer, { animated: true, failOn: "error", limitInputPixels: MAX_PIXELS })
				.gif()
				.toBuffer();
		} else {
			sanitizedBuffer = await instance.jpeg({ quality: 90, mozjpeg: true }).toBuffer();
		}

		return {
			safe: true,
			sanitizedBuffer,
			detectedFormat: magicFormat,
		};
	} catch (err: any) {
		return {
			safe: false,
			reason: "Image failed integrity verification and may be corrupted or disguised",
		};
	}
}
