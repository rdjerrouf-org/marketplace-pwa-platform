'use client'

import { useState } from 'react'
import {
  MessageSquare,
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Send,
  X
} from 'lucide-react'
import {
  addOrderNote,
  updateOrderNote,
  deleteOrderNote,
  type OrderNote
} from '@/app/actions/order-enhancements'

interface OrderNotesProps {
  orderId: string
  tenantId: string
  initialNotes: OrderNote[]
  locale: 'fr' | 'ar'
  canEdit: boolean
}

export function OrderNotes({
  orderId,
  tenantId,
  initialNotes,
  locale,
  canEdit
}: OrderNotesProps) {
  const isRTL = locale === 'ar'
  const [notes, setNotes] = useState<OrderNote[]>(initialNotes)
  const [newNote, setNewNote] = useState('')
  const [isCustomerVisible, setIsCustomerVisible] = useState(false)
  const [isAdding, setIsAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // Labels
  const labels = {
    title: locale === 'ar' ? 'ملاحظات الطلب' : 'Notes de Commande',
    noNotes: locale === 'ar' ? 'لا توجد ملاحظات' : 'Aucune Note',
    addNote: locale === 'ar' ? 'إضافة ملاحظة' : 'Ajouter une Note',
    placeholder: locale === 'ar' ? 'اكتب ملاحظة...' : 'Écrire une note...',
    customerVisible: locale === 'ar' ? 'مرئية للعميل' : 'Visible au Client',
    internalOnly: locale === 'ar' ? 'داخلية فقط' : 'Interne Uniquement',
    send: locale === 'ar' ? 'إرسال' : 'Envoyer',
    edit: locale === 'ar' ? 'تعديل' : 'Modifier',
    delete: locale === 'ar' ? 'حذف' : 'Supprimer',
    save: locale === 'ar' ? 'حفظ' : 'Enregistrer',
    cancel: locale === 'ar' ? 'إلغاء' : 'Annuler',
    by: locale === 'ar' ? 'بواسطة' : 'par'
  }

  // Handle add note
  const handleAddNote = async () => {
    if (!newNote.trim()) return

    setIsAdding(true)
    try {
      const { data, error } = await addOrderNote(orderId, tenantId, {
        note: newNote,
        is_customer_visible: isCustomerVisible
      })

      if (error) {
        alert(error)
        return
      }

      if (data) {
        setNotes([data, ...notes])
        setNewNote('')
        setIsCustomerVisible(false)
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to add note')
    } finally {
      setIsAdding(false)
    }
  }

  // Handle update note
  const handleUpdateNote = async (noteId: string) => {
    if (!editText.trim()) return

    try {
      const { data, error } = await updateOrderNote(noteId, tenantId, {
        note: editText
      })

      if (error) {
        alert(error)
        return
      }

      if (data) {
        setNotes(notes.map(n => n.id === noteId ? data : n))
        setEditingId(null)
        setEditText('')
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update note')
    }
  }

  // Handle delete note
  const handleDeleteNote = async (noteId: string) => {
    try {
      const { error } = await deleteOrderNote(noteId, tenantId)

      if (error) {
        alert(error)
        return
      }

      setNotes(notes.filter(n => n.id !== noteId))
      setDeletingId(null)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete note')
    }
  }

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(locale === 'ar' ? 'ar-DZ' : 'fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
        <MessageSquare className="w-6 h-6 text-blue-600" />
        {labels.title}
      </h2>

      {/* Add Note Form */}
      {canEdit && (
        <div className="mb-6 border rounded-lg p-4 bg-gray-50">
          <textarea
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder={labels.placeholder}
            className="w-full px-3 py-2 border border-gray-300 rounded-md resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={3}
            dir={isRTL ? 'rtl' : 'ltr'}
          />
          <div className={`mt-3 flex items-center justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
            <label className={`flex items-center gap-2 cursor-pointer ${isRTL ? 'flex-row-reverse' : ''}`}>
              <input
                type="checkbox"
                checked={isCustomerVisible}
                onChange={(e) => setIsCustomerVisible(e.target.checked)}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-sm text-gray-700 flex items-center gap-1">
                {isCustomerVisible ? (
                  <>
                    <Eye className="w-4 h-4" />
                    {labels.customerVisible}
                  </>
                ) : (
                  <>
                    <EyeOff className="w-4 h-4" />
                    {labels.internalOnly}
                  </>
                )}
              </span>
            </label>
            <button
              onClick={handleAddNote}
              disabled={!newNote.trim() || isAdding}
              className={`flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${isRTL ? 'flex-row-reverse' : ''}`}
            >
              <Send className="w-4 h-4" />
              <span>{labels.send}</span>
            </button>
          </div>
        </div>
      )}

      {/* Notes List */}
      {notes.length === 0 ? (
        <div className="text-center py-12">
          <MessageSquare className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-600">{labels.noNotes}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {notes.map((note) => (
            <div
              key={note.id}
              className={`border rounded-lg p-4 ${note.is_customer_visible ? 'border-blue-200 bg-blue-50' : 'border-gray-200'}`}
            >
              {editingId === note.id ? (
                <div className="space-y-3">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md resize-none"
                    rows={3}
                    dir={isRTL ? 'rtl' : 'ltr'}
                  />
                  <div className={`flex gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <button
                      onClick={() => handleUpdateNote(note.id)}
                      className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 text-sm"
                    >
                      {labels.save}
                    </button>
                    <button
                      onClick={() => {
                        setEditingId(null)
                        setEditText('')
                      }}
                      className="px-3 py-1 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 text-sm"
                    >
                      {labels.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className={`flex items-start justify-between ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <div className="flex-1">
                      <p className="text-gray-900 whitespace-pre-wrap" dir={isRTL ? 'rtl' : 'ltr'}>{note.note}</p>
                      <div className={`mt-2 flex items-center gap-3 text-sm text-gray-600 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <span>
                          {note.profiles?.full_name || note.profiles?.email || 'Unknown'}
                        </span>
                        <span>•</span>
                        <span>{formatDate(note.created_at)}</span>
                        {note.is_customer_visible && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1 text-blue-600">
                              <Eye className="w-3 h-3" />
                              {labels.customerVisible}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    {canEdit && (
                      <div className={`flex gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <button
                          onClick={() => {
                            setEditingId(note.id)
                            setEditText(note.note)
                          }}
                          className="p-1 hover:bg-gray-200 rounded transition-colors"
                          title={labels.edit}
                        >
                          <Edit className="w-4 h-4 text-gray-600" />
                        </button>
                        {deletingId === note.id ? (
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleDeleteNote(note.id)}
                              className="p-1 hover:bg-red-100 rounded transition-colors"
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </button>
                            <button
                              onClick={() => setDeletingId(null)}
                              className="p-1 hover:bg-gray-200 rounded transition-colors"
                            >
                              <X className="w-4 h-4 text-gray-600" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setDeletingId(note.id)}
                            className="p-1 hover:bg-gray-200 rounded transition-colors"
                            title={labels.delete}
                          >
                            <Trash2 className="w-4 h-4 text-gray-600" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
