//api.ts
import { apiClient } from "@/app/api";
import { upload, ImageKitAbortError, ImageKitInvalidRequestError, ImageKitServerError, UploadResponse } from '@imagekit/javascript';

export interface User {
  _id: string;
  email: string;
  role: string;
  profileImage?: { fileId: string; url: string };  // add this
  __v: number;
  createdAt: string;
  updatedAt: string;
}

export interface GetMeSuccessResponse {
  user: User;
}

export interface ApiErrorResponse {
  message: string;
  statusCode: number;
}

export interface ImageKitAuthParams {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
}

export interface SaveImageDto {
  fileId: string;
  url: string;
}

export interface SaveProfileImageSuccessResponse {
  message: string;
  profileImage: {
    fileId: string;
    url: string;
  };
}

export async function getMe(): Promise<GetMeSuccessResponse> {
  try {
    const response = await apiClient.get<GetMeSuccessResponse>("/users/me");
    return response.data;
  } catch (error: any) {
    const apiError: ApiErrorResponse = {
      message:
        error?.response?.data?.message ??
        error?.message ??
        "Something went wrong while fetching your profile.",
      statusCode: error?.response?.status ?? 500,
    };
    throw apiError;
  }
}

export async function getImageKitAuthParams(): Promise<ImageKitAuthParams> {
  try {
    const response = await apiClient.get<ImageKitAuthParams>(
      "/users/imagekit-auth"
    );
    return response.data;
  } catch (error: any) {
    const apiError: ApiErrorResponse = {
      message:
        error?.response?.data?.message ??
        error?.message ??
        "Something went wrong while fetching image upload auth.",
      statusCode: error?.response?.status ?? 500,
    };
    throw apiError;
  }
}

export async function saveProfileImage(
  fileId: string,
  url: string,
): Promise<SaveProfileImageSuccessResponse> {
  try {
    const payload: SaveImageDto = { fileId, url };
    const response = await apiClient.post<SaveProfileImageSuccessResponse>(
      "/users/profile-image",
      payload,
    );
    return response.data;
  } catch (error: any) {
    const apiError: ApiErrorResponse = {
      message:
        error?.response?.data?.message ??
        error?.message ??
        "Something went wrong while saving your profile image.",
      statusCode: error?.response?.status ?? 500,
    };
    throw apiError;
  }
}

/**
 * Uploads to ImageKit AND saves the returned fileId + url to the backend.
 */
export async function uploadAndSaveProfileImage(
  file: File,
  folder?: string,
): Promise<SaveProfileImageSuccessResponse> {
  const uploadResponse = await uploadImageToImageKit(file, folder);

  const { fileId, url } = uploadResponse;
  if (!fileId || !url) {
    throw {
      message: "ImageKit upload did not return a fileId/url.",
      statusCode: 502,
    } satisfies ApiErrorResponse;
  }

  return saveProfileImage(fileId, url);
}

export async function uploadImageToImageKit(
  file: File,
  folder?: string,
): Promise<UploadResponse> {
  try {
    const authParams = await getImageKitAuthParams();

    const uploadResponse = await upload({
      file,
      fileName: file.name,
      token: authParams.token,
      expire: authParams.expire,
      signature: authParams.signature,
      publicKey: authParams.publicKey,
      folder: folder || '/uav/avatars',
    });

    console.log('Upload successful:', uploadResponse);
    return uploadResponse; // has .fileId and .url
  } catch (error: any) {
    if (error instanceof ImageKitAbortError) {
      console.error('Upload aborted:', error.reason);
    } else if (error instanceof ImageKitInvalidRequestError) {
      console.error('Invalid request:', error.message);
    } else if (error instanceof ImageKitServerError) {
      console.error('Server error:', error.message);
    } else {
      console.error('Upload error:', error);
    }
    throw error;
  }
}

export async function signOut(): Promise<void> {
  await apiClient.post("/auth/signout");
}