'use client'

import { useState, useEffect } from 'react'
import {
  Upload,
  Trash2,
  Star,
  GripVertical,
  Plus,
  Loader2,
  Image as ImageIcon
} from 'lucide-react'
import Image from 'next/image'
import {
  getProductImages,
  addProductImage,
  deleteProductImage,
  setPrimaryImage,
  reorderProductImages,
  type ProductImage
} from '@/app/actions/product-images'
import { createClient } from '@/lib/supabase/client'

interface ProductImageGalleryProps {
  productId: string
  tenantId: string
  locale?: 'fr' | 'ar'
  canEdit?: boolean
}

export function ProductImageGallery({
  productId,
  tenantId,
  locale = 'ar',
  canEdit = true
}: ProductImageGalleryProps) {
  const isRTL = locale === 'ar'
  const [images, setImages] = useState<ProductImage[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Labels
  const labels = {
    title: locale === 'ar' ? 'معرض الصور' : 'Galerie d\'Images',
    uploadImage: locale === 'ar' ? 'رفع صورة' : 'Télécharger une Image',
    primary: locale === 'ar' ? 'صورة رئيسية' : 'Image Principale',
    setPrimary: locale === 'ar' ? 'جعلها رئيسية' : 'Définir comme Principale',
    delete: locale === 'ar' ? 'حذف' : 'Supprimer',
    noImages: locale === 'ar' ? 'لا توجد صور' : 'Aucune Image',
    uploading: locale === 'ar' ? 'جاري الرفع...' : 'Téléchargement...',
    dragDrop: locale === 'ar' ? 'اسحب الصور لإعادة الترتيب' : 'Faites glisser pour réorganiser'
  }

  // Fetch images
  useEffect(() => {
    const fetchImages = async () => {
      const { data } = await getProductImages(productId)
      if (data) {
        setImages(data)
      }
      setLoading(false)
    }
    fetchImages()
  }, [productId])

  // Handle image upload
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const supabase = createClient()

      // Upload to Supabase storage
      const fileExt = file.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
      const filePath = `${tenantId}/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        })

      if (uploadError) throw uploadError

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(filePath)

      // Add to database
      const { data: newImage, error: dbError } = await addProductImage(productId, tenantId, {
        image_url: publicUrl,
        alt_text: file.name
      })

      if (dbError) throw new Error(dbError)

      if (newImage) {
        setImages([...images, newImage])
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to upload image')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  // Handle delete image
  const handleDelete = async (imageId: string) => {
    setDeletingId(imageId)
    try {
      const { error } = await deleteProductImage(imageId, tenantId)
      if (error) throw new Error(error)

      setImages(images.filter(img => img.id !== imageId))
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete image')
    } finally {
      setDeletingId(null)
    }
  }

  // Handle set primary
  const handleSetPrimary = async (imageId: string) => {
    try {
      const { error } = await setPrimaryImage(imageId, productId, tenantId)
      if (error) throw new Error(error)

      setImages(images.map(img => ({
        ...img,
        is_primary: img.id === imageId
      })))
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to set primary image')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className={`${isRTL ? 'text-right' : 'text-left'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      <div className={`flex items-center justify-between mb-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <ImageIcon className="w-5 h-5" />
          {labels.title}
        </h3>

        {canEdit && (
          <label className={`inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}>
            <Upload className="w-5 h-5" />
            <span>{labels.uploadImage}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={uploading}
              className="hidden"
            />
          </label>
        )}
      </div>

      {uploading && (
        <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span className="text-blue-900">{labels.uploading}</span>
          </div>
        </div>
      )}

      {images.length === 0 ? (
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
          <ImageIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-600 mb-4">{labels.noImages}</p>
          {canEdit && (
            <label className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors">
              <Plus className="w-5 h-5" />
              <span>{labels.uploadImage}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {images.map((image) => (
            <div
              key={image.id}
              className={`relative group border rounded-lg overflow-hidden ${
                image.is_primary ? 'border-yellow-400 border-2' : 'border-gray-200'
              }`}
            >
              {/* Image */}
              <div className="aspect-square relative bg-gray-100">
                <Image
                  src={image.image_url}
                  alt={image.alt_text || 'Product image'}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                />
              </div>

              {/* Primary Badge */}
              {image.is_primary && (
                <div className="absolute top-2 left-2 bg-yellow-400 text-yellow-900 px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1">
                  <Star className="w-3 h-3 fill-current" />
                  {labels.primary}
                </div>
              )}

              {/* Actions Overlay */}
              {canEdit && (
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  {!image.is_primary && (
                    <button
                      onClick={() => handleSetPrimary(image.id)}
                      className="p-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors"
                      title={labels.setPrimary}
                    >
                      <Star className="w-5 h-5" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(image.id)}
                    disabled={deletingId === image.id}
                    className="p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                    title={labels.delete}
                  >
                    {deletingId === image.id ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Trash2 className="w-5 h-5" />
                    )}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
