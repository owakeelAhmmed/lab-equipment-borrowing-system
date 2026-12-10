import { v2 as cloudinary } from "cloudinary";
import { env } from "../config/env.js";

const EQUIPMENT_UPLOAD_FOLDER = "labtrack/equipment";
const PROFILE_UPLOAD_FOLDER = "labtrack/profiles";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME &&
      env.CLOUDINARY_API_KEY &&
      env.CLOUDINARY_API_SECRET
  );
}

function configureCloudinary(): void {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
  }

  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export interface CloudinaryUploadSignature {
  signature: string;
  timestamp: number;
  cloudName: string;
  apiKey: string;
  folder: string;
}

export function generateEquipmentUploadSignature(): CloudinaryUploadSignature {
  return generateSignedUploadForFolder(EQUIPMENT_UPLOAD_FOLDER);
}

export function generateProfileUploadSignature(): CloudinaryUploadSignature {
  return generateSignedUploadForFolder(PROFILE_UPLOAD_FOLDER);
}

function generateSignedUploadForFolder(folder: string): CloudinaryUploadSignature {
  configureCloudinary();

  const timestamp = Math.round(Date.now() / 1000);
  const paramsToSign = {
    folder,
    timestamp,
  };

  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    env.CLOUDINARY_API_SECRET!
  );

  return {
    signature,
    timestamp,
    cloudName: env.CLOUDINARY_CLOUD_NAME!,
    apiKey: env.CLOUDINARY_API_KEY!,
    folder,
  };
}

export async function deleteCloudinaryImage(publicId: string): Promise<void> {
  if (!publicId || !isCloudinaryConfigured()) {
    return;
  }

  try {
    configureCloudinary();
    await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
  } catch (error) {
    console.warn(
      `[cloudinary] Failed to delete image "${publicId}":`,
      error instanceof Error ? error.message : error
    );
  }
}
