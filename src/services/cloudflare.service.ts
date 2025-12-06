import axios from "axios";

/**
 * Upload file to Cloudflare R2 (API Upload)
 * Requires:
 * CLOUDFLARE_ACCOUNT_ID
 * CLOUDFLARE_R2_BUCKET_NAME
 * CLOUDFLARE_API_TOKEN
 * CLOUDFLARE_R2_PUBLIC_URL
 */
export const uploadToR2 = async (
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<string> => {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const bucket = process.env.CLOUDFLARE_R2_BUCKET_NAME;
  const publicUrl = process.env.CLOUDFLARE_R2_PUBLIC_URL;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;

  if (!accountId || !bucket || !publicUrl || !apiToken) {
    throw new Error("Missing Cloudflare R2 environment variables");
  }

  // Upload URL (R2 API)
  const uploadUrl = `https://api.cloudflare.com/client/v4/accounts/${accountId}/r2/buckets/${bucket}/objects/${filename}`;

  // Upload using PUT
  await axios.put(uploadUrl, buffer, {
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": mimeType,
    },
  });

  // Public URL for showing image
  return `${publicUrl}/${filename}`;
};

/**
 * Main upload function for entire backend
 */
export const uploadToCloudflare = async (
  fileBuffer: Buffer,
  filename: string,
  mimeType: string = "image/jpeg"
): Promise<string> => {
  return await uploadToR2(fileBuffer, filename, mimeType);
};
