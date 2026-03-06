// utils/supabaseUpload.ts
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface UploadOptions {
  bucket?: string;
  folder?: string;
  userId?: string;
  maxFileSize?: number; // in bytes
  allowedTypes?: string[];
  ttl?: number; // Time to live in milliseconds
  autoDelete?: boolean; // Whether to auto-delete after TTL
}

export interface UploadResult {
  success: boolean;
  fileUrl?: string;
  filePath?: string;
  error?: string;
}

/**
 * Upload a file to Supabase Storage with optional auto-deletion
 * @param file - The file to upload
 * @param options - Upload configuration options
 * @returns Upload result with file URL or error
 */
export async function uploadToSupabase(
  file: File,
  options: UploadOptions = {}
): Promise<UploadResult> {
  const {
    bucket = 'photos', // default for images
    folder = 'profile-images',
    userId = 'anonymous',
    maxFileSize = 10 * 1024 * 1024, // 10MB default
    allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
    ttl = 3600000, // 1 hour
    autoDelete = true,
  } = options;

  try {
    // Validate file size
    if (file.size > maxFileSize) {
      return {
        success: false,
        error: `File size must be less than ${maxFileSize / (1024 * 1024)}MB`,
      };
    }

    // Validate file type
    if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
      return {
        success: false,
        error: `Invalid file type. Allowed: ${allowedTypes.join(', ')}`,
      };
    }

    // Generate unique filename
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 8);
    const fileExt = file.name.split('.').pop() || 'webm';
    const fileName = `${userId}_${timestamp}_${randomId}.${fileExt}`;
    const filePath = folder ? `${folder}/${fileName}` : fileName;

    // Upload
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      console.error('Supabase upload error:', uploadError);
      return {
        success: false,
        error: `Upload failed: ${uploadError.message}`,
      };
    }

    // Get public URL
    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(filePath);
    const fileUrl = urlData.publicUrl;

    if (!fileUrl) {
      return {
        success: false,
        error: 'Failed to generate public URL',
      };
    }

    // Auto-delete (disabled for recordings)
    if (autoDelete && ttl > 0) {
      setTimeout(async () => {
        try {
          await supabase.storage.from(bucket).remove([filePath]);
          console.log(`Auto-deleted: ${filePath}`);
        } catch (err) {
          console.error('Auto-delete failed:', err);
        }
      }, ttl);
    }

    return {
      success: true,
      fileUrl,
      filePath,
    };
  } catch (err: unknown) {
    const errorMessage = err instanceof Error ? err.message : 'Upload failed';
    console.error('Upload error:', err);
    return {
      success: false,
      error: errorMessage,
    };
  }
}

// Keep your existing helpers
export async function deleteFromSupabase(
  filePath: string,
  bucket: string = 'photos'
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase.storage.from(bucket).remove([filePath]);
    return error ? { success: false, error: error.message } : { success: true };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Delete failed' };
  }
}

export function getPublicUrl(
  filePath: string,
  bucket: string = 'photos'
): string | null {
  const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
  return data.publicUrl || null;
}