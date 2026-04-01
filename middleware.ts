// Auth Middleware
// This runs BEFORE every page request. It acts as a security gate:
//   - Not logged in + visiting /dashboard? → Redirect to /login
//   - Logged in + visiting /login? → Redirect to /dashboard
//   - Also refreshes the auth session cookie on every request

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  // Create a response that we can modify (add/update cookies)
  let response = NextResponse.next({
    request: { headers: request.headers },
  })

  // Create a Supabase client that can read/write cookies
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          // Update cookies on both the request and response
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value)
            response = NextResponse.next({
              request: { headers: request.headers },
            })
            response.cookies.set(name, value, options)
          })
        },
      },
    }
  )

  // Check if the user is logged in (this also refreshes the session)
  const { data: { user } } = await supabase.auth.getUser()

  const pathname = request.nextUrl.pathname

  // Protected routes: redirect to login if not authenticated
  const protectedRoutes = ['/dashboard', '/folders', '/reconciliation', '/settings', '/notifications']
  const isProtected = protectedRoutes.some(route => pathname.startsWith(route))

  if (!user && isProtected) {
    const loginUrl = new URL('/login', request.url)
    return NextResponse.redirect(loginUrl)
  }

  // Auth routes: redirect to dashboard if already logged in
  const authRoutes = ['/login', '/signup']
  const isAuthRoute = authRoutes.includes(pathname)

  if (user && isAuthRoute) {
    const dashboardUrl = new URL('/dashboard', request.url)
    return NextResponse.redirect(dashboardUrl)
  }

  // Root page: redirect based on auth status
  if (pathname === '/') {
    const redirectUrl = user ? '/dashboard' : '/login'
    return NextResponse.redirect(new URL(redirectUrl, request.url))
  }

  return response
}

// Tell Next.js which routes this middleware applies to
// (skip static files and images — they don't need auth checks)
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/auth).*)',
  ],
}
