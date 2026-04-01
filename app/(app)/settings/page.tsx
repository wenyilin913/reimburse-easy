// Settings Page — redirects to the company sub-page
import { redirect } from 'next/navigation'

export default function SettingsPage() {
  redirect('/settings/company')
}
