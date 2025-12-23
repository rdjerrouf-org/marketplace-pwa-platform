'use client'

import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'

/**
 * Export Button Props
 *
 * Props for the ExportButton component that triggers CSV exports.
 */
interface ExportButtonProps {
  /**
   * Export handler function
   * Should return CSV data string or null on error
   */
  onExport: () => Promise<{ data: string | null; error: string | null }>

  /**
   * Filename for downloaded CSV (without .csv extension)
   * @example "customers-export-2024-12-22"
   */
  filename: string

  /**
   * Button label text
   * @example "Export Customers" or "تصدير العملاء"
   */
  label: string

  /**
   * Optional locale for date formatting in filename
   * @default 'ar'
   */
  locale?: string

  /**
   * Optional CSS classes for button styling
   */
  className?: string
}

/**
 * Export Button Component
 *
 * Reusable button component for exporting data to CSV files.
 *
 * **Features**:
 * - Shows loading state during export
 * - Automatically triggers browser download
 * - Error handling with user feedback
 * - Accessible button with proper ARIA labels
 * - Responsive design with icon + text
 *
 * **How It Works**:
 * 1. User clicks button
 * 2. Button shows loading spinner
 * 3. Calls onExport() function (server action)
 * 4. Creates Blob from CSV data
 * 5. Creates temporary download link
 * 6. Triggers download automatically
 * 7. Cleans up temporary link
 *
 * @example
 * <ExportButton
 *   onExport={async () => await exportCustomersToCSV(tenantId, locale)}
 *   filename="customers-export-2024-12-22"
 *   label="Export Customers"
 *   locale="ar"
 * />
 *
 * @example
 * // Arabic example
 * <ExportButton
 *   onExport={async () => await exportOrdersToCSV(tenantId, 'ar')}
 *   filename={`orders-${new Date().toISOString().split('T')[0]}`}
 *   label="تصدير الطلبات"
 *   locale="ar"
 * />
 */
export default function ExportButton({
  onExport,
  filename,
  label,
  locale = 'ar',
  className = ''
}: ExportButtonProps) {
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /**
   * Handle Export Click
   *
   * Executes the export process:
   * 1. Sets loading state
   * 2. Calls export function
   * 3. Creates CSV file download
   * 4. Handles errors
   */
  const handleExport = async () => {
    try {
      setIsExporting(true)
      setError(null)

      // Call export function (server action)
      const { data, error } = await onExport()

      if (error || !data) {
        throw new Error(error || 'Export failed')
      }

      // Create Blob from CSV data
      const blob = new Blob([data], { type: 'text/csv;charset=utf-8;' })

      // Create download link
      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)

      link.setAttribute('href', url)
      link.setAttribute('download', `${filename}.csv`)
      link.style.visibility = 'hidden'

      // Add to DOM, trigger download, then remove
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)

      // Clean up URL object
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Export error:', err)
      setError(err instanceof Error ? err.message : 'Export failed')
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div>
      <button
        onClick={handleExport}
        disabled={isExporting}
        className={`
          inline-flex items-center gap-2 px-4 py-2
          bg-green-600 text-white rounded-lg
          hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed
          transition-colors font-medium text-sm
          ${className}
        `}
        aria-label={label}
      >
        {isExporting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{locale === 'ar' ? 'جاري التصدير...' : 'Exportation...'}</span>
          </>
        ) : (
          <>
            <Download className="w-4 h-4" />
            <span>{label}</span>
          </>
        )}
      </button>

      {/* Error Message */}
      {error && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {locale === 'ar' ? 'خطأ في التصدير: ' : 'Erreur d\'exportation: '}
          {error}
        </p>
      )}
    </div>
  )
}
