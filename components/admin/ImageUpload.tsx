'use client'

import { useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Upload, X, Image as ImageIcon } from 'lucide-react'
import Image from 'next/image'
import { compressImage, validateImageFile, formatFileSize, IMAGE_PRESETS } from '@/lib/utils/image-compression'

interface ImageUploadProps {
  value?: string
  onChange: (url: string) => void
  bucket: 'product-images' | 'category-images'
  folder?: string
  accept?: string
  maxSize?: number // in MB
  className?: string
}

export default function ImageUpload({
  value,
  onChange,
  bucket,
  folder = '',
  accept = 'image/*',
  maxSize = 5,
  className = ''
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setError(null)

    // Validate type + a generous original-size cap (we compress it down after)
    const validation = validateImageFile(file)
    if (!validation.valid) {
      setError(validation.error || 'Invalid image file')
      return
    }

    try {
      setUploading(true)

      // Compress + resize to WebP in the browser before upload.
      // Cuts Supabase storage + egress and speeds up loads on slow networks.
      const compressed = await compressImage(file, IMAGE_PRESETS.display)
      console.log(
        `🗜️ ImageUpload: ${formatFileSize(compressed.originalSize)} → ` +
        `${formatFileSize(compressed.compressedSize)} (${compressed.compressionRatio}% smaller)`
      )
      const uploadFile = compressed.file

      // Generate unique filename using the compressed format (webp/jpeg)
      const timestamp = Date.now()
      const randomString = Math.random().toString(36).substring(2, 8)
      const fileName = `${timestamp}-${randomString}.${compressed.format}`
      const filePath = folder ? `${folder}/${fileName}` : fileName

      // Upload the compressed file to Supabase Storage.
      // Long cache lifetime — image URLs are content-addressed (unique names).
      const { data, error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, uploadFile, {
          cacheControl: '31536000', // 1 year
          contentType: uploadFile.type,
          upsert: false
        })

      if (uploadError) {
        throw uploadError
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath)

      onChange(publicUrl)
    } catch (err) {
      console.error('Upload error:', err)
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleRemove = async () => {
    if (!value) return

    try {
      // Extract file path from URL for deletion
      const url = new URL(value)
      const filePath = url.pathname.split(`/storage/v1/object/public/${bucket}/`)[1]

      if (filePath) {
        await supabase.storage
          .from(bucket)
          .remove([filePath])
      }

      onChange('')
    } catch (err) {
      console.error('Error removing image:', err)
    }
  }

  const triggerFileSelect = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Current Image Display */}
      {value && (
        <div className="relative inline-block">
          <div className="relative w-32 h-32 border-2 border-gray-200 rounded-lg overflow-hidden">
            <Image
              src={value}
              alt="Uploaded image"
              fill
              className="object-cover"
              sizes="128px"
            />
          </div>
          <button
            type="button"
            onClick={handleRemove}
            className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
            title="Remove image"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload Area */}
      <div className="space-y-2">
        <div
          onClick={triggerFileSelect}
          className={`
            border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer
            hover:border-gray-400 hover:bg-gray-50 transition-colors
            ${uploading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
        >
          {uploading ? (
            <div className="flex flex-col items-center">
              <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-2" />
              <p className="text-sm text-gray-600">Uploading...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              {value ? (
                <>
                  <Upload className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600">Click to replace image</p>
                </>
              ) : (
                <>
                  <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-600">Click to upload image</p>
                </>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Auto-optimized to WebP • JPG, PNG, WebP, AVIF
              </p>
            </div>
          )}
        </div>

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          onChange={handleFileSelect}
          className="hidden"
          disabled={uploading}
        />
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-3">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}
    </div>
  )
}