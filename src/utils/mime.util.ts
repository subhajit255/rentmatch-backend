export const getMimeType = (extension: string): string => {
    const map: Record<string, string> = {
        // Images
        png: "image/png",
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        webp: "image/webp",
        gif: "image/gif",

        // Audio
        mp3: "audio/mpeg",
        wav: "audio/wav",
        ogg: "audio/ogg",
        m4a: "audio/mp4",

        // Video
        mp4: "video/mp4",
        webm: "video/webm",
        mov: "video/quicktime",
        mkv: "video/x-matroska"
    };

    return map[extension.toLowerCase()] || "application/octet-stream";
};
