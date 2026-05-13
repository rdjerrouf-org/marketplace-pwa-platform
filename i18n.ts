import { notFound } from 'next/navigation';
import { getRequestConfig } from 'next-intl/server';

// Can be imported from a shared config
const locales = ['ar', 'fr', 'en'];

export default getRequestConfig(async ({ requestLocale }) => {
  const locale = (await requestLocale) ?? 'ar'
  if (!locales.includes(locale)) notFound()

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default
  }
})