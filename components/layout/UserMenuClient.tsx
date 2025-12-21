'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { LogOut, ShoppingBag, Settings, ChevronDown } from 'lucide-react'
import { signOut } from '@/app/actions/auth'

interface UserMenuClientProps {
  userName: string
  userEmail: string
  tenantSlug: string
  locale: 'fr' | 'ar'
}

export function UserMenuClient({ userName, userEmail, tenantSlug, locale }: UserMenuClientProps) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSignOut = async () => {
    await signOut()
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1.5 hover:bg-green-50 rounded-full transition-colors"
        data-testid="user-menu-button"
      >
        <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
          <span className="text-white text-sm font-semibold">
            {userName.charAt(0).toUpperCase()}
          </span>
        </div>
        <ChevronDown className={`w-4 h-4 text-gray-600 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-200 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="p-4 border-b border-gray-100">
            <p className="text-sm font-semibold text-gray-900">{userName}</p>
            <p className="text-xs text-gray-500 truncate">{userEmail}</p>
          </div>

          <div className="py-2">
            <Link
              href={`/stores/${tenantSlug}/orders?locale=${locale}`}
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-green-50 transition-colors text-gray-700"
              onClick={() => setIsOpen(false)}
            >
              <ShoppingBag className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium">
                {locale === 'ar' ? 'طلباتي' : 'Mes commandes'}
              </span>
            </Link>

            <Link
              href={`/stores/${tenantSlug}/profile?locale=${locale}`}
              className="flex items-center gap-3 px-4 py-2.5 hover:bg-green-50 transition-colors text-gray-700"
              onClick={() => setIsOpen(false)}
            >
              <Settings className="w-4 h-4 text-green-600" />
              <span className="text-sm font-medium">
                {locale === 'ar' ? 'الإعدادات' : 'Paramètres'}
              </span>
            </Link>
          </div>

          <div className="border-t border-gray-100 py-2">
            <form action={handleSignOut}>
              <button
                type="submit"
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-red-50 transition-colors text-red-600 w-full text-left"
                data-testid="sign-out-button"
              >
                <LogOut className="w-4 h-4" />
                <span className="text-sm font-medium">
                  {locale === 'ar' ? 'تسجيل الخروج' : 'Se déconnecter'}
                </span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
