// src/middleware.ts
// NextAuth route-protection middleware
// Redirects unauthenticated requests to /login for protected routes

import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export default withAuth(
  function middleware(req: NextRequest) {
    // Allow the request to proceed; withAuth handles the redirect
    return NextResponse.next()
  },
  {
    callbacks: {
      // Return true = allow through, false = redirect to login
      authorized: ({ token }) => !!token,
    },
    pages: {
      signIn: '/login',
    },
  }
)

// Which routes require authentication
export const config = {
  matcher: [
    '/game/:path*',       // all game pages
    '/dashboard/:path*',  // all dashboard pages
    '/api/users/:path*',  // character API
    '/api/quests/:path*', // quest API
    '/api/achievements/:path*',
    '/api/analytics/:path*',
  ],
}
