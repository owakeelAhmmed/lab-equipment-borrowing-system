# Cloudinary Setup for LabTrack Equipment Images

LabTrack uses **Cloudinary** with **server-side signed uploads** so that only authenticated `ADMIN` and `STAFF` users can upload equipment images directly from the browser to Cloudinary.

## 1. Create a Cloudinary Account

1. Sign up or log in at [https://cloudinary.com](https://cloudinary.com).
2. Open the **Dashboard** to find your:
   - **Cloud Name**
   - **API Key**
   - **API Secret**

## 2. Configure Backend Environment Variables

Add the following variables to `backend/.env` (never commit `backend/.env` or real secrets to Git):

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

## 3. How Signed Uploads Work

1. In the Equipment Creation (`/dashboard/equipment/new`) or Edit (`/dashboard/equipment/[id]/edit`) page, selecting an image validates the file type (`JPEG`, `PNG`, `WebP`) and size (max `5 MB`).
2. The frontend calls `POST /api/equipment/upload-signature` on the Express backend.
3. The backend verifies the user's session and role (`ADMIN` or `STAFF`) and signs the upload parameters (`folder: "labtrack/equipment"`, `timestamp`) using `CLOUDINARY_API_SECRET`.
4. The frontend uploads the image directly to Cloudinary's `https://api.cloudinary.com/v1_1/<cloudName>/image/upload` endpoint and receives `secure_url` and `public_id`.
5. When the equipment form is saved, `imageUrl` (`secure_url`) and `imagePublicId` (`public_id`) are stored in PostgreSQL.
6. When an equipment image is replaced, cleared, or the equipment is deleted, the backend safely removes the old Cloudinary asset if no other equipment record references that `imagePublicId`.
