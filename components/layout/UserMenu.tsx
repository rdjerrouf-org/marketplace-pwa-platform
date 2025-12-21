import { createServerClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { User } from 'lucide-react'
import { UserMenuClient } from './UserMenuClient'

interface UserMenuProps {
  tenantSlug: string
  locale: 'fr' | 'ar'
}

export async function UserMenu({ tenantSlug, locale }: UserMenuProps) {
  const supabase = await createServerClient()
  const { data: { user } } = await supabase.auth.getUser()

  // If not authenticated, show sign-in link
  if (!user) {
    return (
      <Link
        href={`/stores/${tenantSlug}/auth/signin?locale=${locale}`}
        className="p-2 hover:bg-green-50 rounded-full transition-colors"
        title={locale === 'ar' ? 'تسجيل الدخول' : 'Se connecter'}
      >
        <User className="w-5 h-5 text-gray-700" />
      </Link>
    )
  }

  // Get user profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('name')
    .eq('id', user.id)
    .single()

  const userName = profile?.name || user.email?.split('@')[0] || 'User'
  const userEmail = user.email || ''

  return (
    <UserMenuClient
      userName={userName}
      userEmail={userEmail}
      tenantSlug={tenantSlug}
      locale={locale}
    />
  )
}
