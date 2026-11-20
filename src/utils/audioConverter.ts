import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import path from 'path';
import fs from 'fs/promises';
import { v4 as uuidv4 } from 'uuid';

// Set ffmpeg path globally
if (ffmpegStatic) {
	ffmpeg.setFfmpegPath(ffmpegStatic);
}

export interface AudioConversionOptions {
	outputDir?: string;
	filename?: string;
	bitrate?: '64k' | '128k' | '192k' | '256k' | '320k';
	sampleRate?: '22050' | '44100' | '48000';
	quality?: 'low' | 'medium' | 'high' | 'best';
	deleteInput?: boolean;
	propertyId?: string;
}

export interface ConversionResult {
	success: boolean;
	outputPath: string; // The relative path to save in DB
	absolutePath: string; // The full system path
	filename: string;
	originalFilename?: string;
	size: number;
	duration?: number;
	error?: string;
}

class AudioConverter {
	private defaultOptions: AudioConversionOptions = {
		outputDir: './uploads/property-audio',
		bitrate: '192k',
		sampleRate: '44100',
		quality: 'high',
		deleteInput: true
	};

	/**
	 * Process multiple files in parallel
	 */
	public async processBatch(
		files: Express.Multer.File[],
		options: AudioConversionOptions = {}
	): Promise<{ results: ConversionResult[]; summary: { total: number; success: number; failed: number } }> {
		// Use Promise.all to convert videos simultaneously for speed
		const promises = files.map(file => this.convertToMp3(file, options));
		const results = await Promise.all(promises);

		const summary = {
			total: results.length,
			success: results.filter(r => r.success).length,
			failed: results.filter(r => !r.success).length
		};

		// Clean up temp folder generally after batch (optional)
		await this.cleanupTemp();

		return { results, summary };
	}

	/**
	 * Single File Conversion Logic
	 */
	private async convertToMp3(
		input: string | Buffer | Express.Multer.File,
		options: AudioConversionOptions = {}
	): Promise<ConversionResult> {
		const opts = { ...this.defaultOptions, ...options };
		let tempInputPath = '';
		let originalName = '';

		try {
			// 1. Prepare Input
			const prepared = await this.prepareInput(input);
			tempInputPath = prepared.inputPath;
			originalName = prepared.originalFilename || 'unknown';

			// 2. Prepare Output Directory
			const outputBaseDir = opts.outputDir || './uploads/audio';
			const specificDir = opts.propertyId ? path.join(outputBaseDir, opts.propertyId) : outputBaseDir;

			await fs.mkdir(specificDir, { recursive: true });

			// 3. Generate Filename
			const outputFilename = `${uuidv4()}.mp3`;
			const absoluteOutputPath = path.join(specificDir, outputFilename);

			// 4. Perform Conversion (FFMPEG)
			const metadata = await this.runFfmpeg(tempInputPath, absoluteOutputPath, opts);

			// 5. Get File Stats
			const stats = await fs.stat(absoluteOutputPath);

			// 6. Delete Temp Input if requested
			if (opts.deleteInput && tempInputPath) {
				await fs.unlink(tempInputPath).catch(() => { }); // Ignore error if file missing
			}

			return {
				success: true,
				outputPath: path.relative(process.cwd(), absoluteOutputPath).replace(/\\/g, '/'), // Normalized relative path for DB
				absolutePath: absoluteOutputPath,
				filename: outputFilename,
				originalFilename: originalName,
				size: stats.size,
				duration: metadata.duration
			};

		} catch (error: any) {
			console.error(`Conversion Error [${originalName}]:`, error);

			// Cleanup temp on failure
			if (tempInputPath) await fs.unlink(tempInputPath).catch(() => { });

			return {
				success: false,
				outputPath: '',
				absolutePath: '',
				filename: '',
				originalFilename: originalName,
				size: 0,
				error: error.message || 'Conversion failed'
			};
		}
	}

	/**
	 * Handle Multer Buffer or File Path
	 */
	private async prepareInput(
		input: string | Buffer | Express.Multer.File
	): Promise<{ inputPath: string; originalFilename?: string }> {
		const tempDir = path.join(process.cwd(), 'temp');
		await fs.mkdir(tempDir, { recursive: true });

		if (typeof input === 'object' && 'buffer' in input) {
			if ('originalname' in input) {
				// input is an Express.Multer.File
				const ext = path.extname(input.originalname) || '.mp4';
				const tempPath = path.join(tempDir, `temp_${uuidv4()}${ext}`);
				await fs.writeFile(tempPath, input.buffer);
				return { inputPath: tempPath, originalFilename: input.originalname };
			} else {
				// input is a Buffer
				const tempPath = path.join(tempDir, `temp_${uuidv4()}.mp4`);
				await fs.writeFile(tempPath, input);
				return { inputPath: tempPath };
			}
		}

		if (typeof input === 'string') {
			return { inputPath: input, originalFilename: path.basename(input) };
		}

		throw new Error('Invalid input format');
	}
	/**
	 * Wrapper for Fluent-FFMPEG
	 */
	private runFfmpeg(input: string, output: string, opts: AudioConversionOptions): Promise<{ duration: number }> {
		return new Promise((resolve, reject) => {
			ffmpeg(input)
				.toFormat('mp3')
				.audioBitrate(opts.bitrate || '192k')
				.audioFrequency(parseInt(opts.sampleRate || '44100'))
				.audioQuality(this.getQualityValue(opts.quality))
				.outputOptions('-map 0:a:0') // Ensure we only map the first audio track
				.on('end', () => resolve({ duration: 0 })) // Duration logic can be complex in streams, 0 is safe fallback
				.on('error', (err) => reject(err))
				.save(output);
		});
	}

	private getQualityValue(quality?: string): number {
		switch (quality) {
			case 'low': return 9;
			case 'medium': return 5;
			case 'best': return 0;
			case 'high': default: return 2;
		}
	}

	private async cleanupTemp() {
		// Optional: Clean older temp files logic here
	}
}

export const audioConverter = new AudioConverter();


// // Controller
// import { Request, Response } from 'express';
// import mongoose from 'mongoose';
// import { audioConverter } from '../utils/audioConverter'; // Adjust path
// import PropertyModel from '../models/PropertyModel'; // Adjust path

// export const musicalDocumentUpdate = async (req: Request, res: Response) => {
// 	try {
// 		const propertyId = req.params.id || req.body.propertyId; // Adjust based on your route params

// 		// 1. Validation
// 		if (!propertyId || !mongoose.Types.ObjectId.isValid(propertyId)) {
// 			return res.status(400).json({ success: false, message: 'Invalid Property ID' });
// 		}

// 		const files = req.files as { [fieldname: string]: Express.Multer.File[] };
// 		const videoFiles = files?.videos || [];

// 		if (!videoFiles.length) {
// 			return res.status(400).json({ success: false, message: 'No video files uploaded' });
// 		}

// 		// 2. Process Files using the Utility
// 		// We pass the propertyId so the utility can create a subfolder /uploads/property-audio/{id}/
// 		const { results, summary } = await audioConverter.processBatch(videoFiles, {
// 			propertyId: propertyId,
// 			quality: 'high',
// 			deleteInput: true
// 		});

// 		// 3. Filter Successful Conversions for Database Update
// 		const successfulAudios = results
// 			.filter(r => r.success)
// 			.map(r => ({
// 				original_name: r.originalFilename,
// 				file_path: r.outputPath, // Relative path for frontend access
// 				file_name: r.filename,
// 				size: r.size,
// 				mime_type: 'audio/mpeg',
// 				uploaded_at: new Date()
// 			}));

// 		if (successfulAudios.length === 0) {
// 			return res.status(500).json({
// 				success: false,
// 				message: 'All file conversions failed',
// 				errors: results.map(r => r.error)
// 			});
// 		}

// 		// 4. Update Database (Atomic Push)
// 		const updatedProperty = await PropertyModel.findByIdAndUpdate(
// 			propertyId,
// 			{
// 				$push: {
// 					musical_tracks: { $each: successfulAudios }
// 				}
// 			},
// 			{ new: true }
// 		);

// 		// 5. Response
// 		return res.status(200).json({
// 			success: true,
// 			message: 'Audio processing complete',
// 			data: {
// 				total_processed: summary.total,
// 				success_count: summary.success,
// 				failed_count: summary.failed,
// 				tracks: successfulAudios,
// 				failed_files: results.filter(r => !r.success).map(r => ({ name: r.originalFilename, error: r.error }))
// 			}
// 		});

// 	} catch (error: any) {
// 		console.error('Controller Error:', error);
// 		return res.status(500).json({
// 			success: false,
// 			message: 'Internal server error',
// 			error: error.message
// 		});
// 	}
// };

// // route
// router.route("/property/musical/:id") // Added /:id
// 	.post(
// 		generalAuth,
// 		upload.fields([{ name: "videos", maxCount: 5 }]),
// 		musicalDocumentUpdate
// 	);
