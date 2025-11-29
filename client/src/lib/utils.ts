import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Normalize candidate photo values saved in election JSON. Accepts:
// - full URLs (http/https)
// - data URLs (data:...)
// - server paths starting with / (e.g., /api/uploads/...) -> return as-is
// - bare filenames (e.g., 'photo.jpg') -> prefix with /api/uploads/
export function getPhotoUrl(photo?: string | null) {
  if (!photo) return undefined;
  const trimmed = photo.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('data:')) return trimmed;
  if (trimmed.startsWith('/')) return trimmed;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return `/api/uploads/${trimmed}`;
}
