// OpenNext supports Edge middleware. Keep this filename until its Node proxy support is enabled.
import { NextResponse, type NextRequest } from 'next/server';
import { routing } from './i18n/routing';
export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const destination = request.nextUrl.clone();
    destination.pathname = `/vi${pathname.slice(3)}`;
    return NextResponse.redirect(destination, 308);
  }
  if (pathname === '/') {
    const destination = request.nextUrl.clone();
    destination.pathname = '/vi';
    return NextResponse.redirect(destination, 308);
  }
  return NextResponse.next();
}
export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] };
