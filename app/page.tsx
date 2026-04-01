// Root page — the middleware redirects "/" to /login or /dashboard
// This is just a fallback in case middleware doesn't catch it.

import { redirect } from 'next/navigation'

export default function Home() {
  redirect('/login')
}
