'use client'

import { useState } from 'react'

interface ProductTabsProps {
  locale?: 'fr' | 'ar'
  onTabChange?: (tab: string) => void
}

export function ProductTabs({ locale = 'fr', onTabChange }: ProductTabsProps) {
  const [activeTab, setActiveTab] = useState('popular')
  const isRTL = locale === 'ar'

  const tabs = [
    { id: 'popular', label: locale === 'ar' ? 'الأكثر طلباً' : 'Populaire', labelEn: 'Popular' },
    { id: 'recent', label: locale === 'ar' ? 'الأحدث' : 'Récent', labelEn: 'Recent' },
    { id: 'offers', label: locale === 'ar' ? 'العروض' : 'Offres', labelEn: 'Offers' },
    { id: 'new', label: locale === 'ar' ? 'جديد' : 'Nouveautés', labelEn: "What's New" }
  ]

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId)
    onTabChange?.(tabId)
  }

  return (
    <div className={`flex gap-2 overflow-x-auto scrollbar-hide pb-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => handleTabClick(tab.id)}
          className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 ${
            activeTab === tab.id
              ? 'bg-orange-500 text-white shadow-md'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
