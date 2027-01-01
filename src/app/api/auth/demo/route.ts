import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';
import { signAuthToken } from '@/lib/auth-cookie';

const DEMO_EMAILS: Record<string, string> = {
  admin: 'admin@demo.com',
  student: 'student@demo.com',
};

/**
 * GET /api/auth/demo?role=admin&redirect=/admin
 *
 * Used by middleware for seamless auto-login via redirect.
 * Logs the user in and redirects to the target page.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role') || 'student';
    const redirect = searchParams.get('redirect') || '/dashboard';

    if (!['admin', 'student'].includes(role)) {
      return NextResponse.redirect(new URL('/login?demo_fallback=1', request.url));
    }

    const demoEmail = DEMO_EMAILS[role];
    let user = await prisma.user.findUnique({ where: { email: demoEmail } });
    if (!user) {
      user = await prisma.user.findFirst({ where: { role } });
    }

    if (!user) {
      const isAdmin = role === 'admin';
      let defaultClassId: string | null = null;
      if (role === 'student') {
        const firstClass = await prisma.class.findFirst({
          where: { isActive: true },
          orderBy: { number: 'asc' },
          select: { id: true },
        });
        defaultClassId = firstClass?.id ?? null;
      }

      user = await prisma.user.create({
        data: {
          email: demoEmail,
          name: isAdmin ? 'Demo Admin' : 'Demo Student',
          role,
          password: null,
          provider: 'demo',
          emailVerified: true,
          classId: defaultClassId,
        },
      });
    }

    const token = await signAuthToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.redirect(new URL(redirect, request.url));
    response.cookies.set('eduAuthToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Demo GET login error:', error);
    return NextResponse.redirect(new URL('/login?demo_fallback=1', request.url));
  }
}

/**
 * POST /api/auth/demo
 *
 * Demo login — no password required.
 * Allows instant access to the admin panel or student dashboard
 * for testing/development purposes.
 *
 * Body: { role: "admin" | "student" }
 *
 * Flow:
 * 1. Finds the demo user by email (student@demo.com or admin@demo.com)
 * 2. If not found, falls back to any user with the role
 * 3. If still not found, creates a new demo user
 * 4. For new demo students, auto-assigns the first active class
 * 5. Signs an auth token and sets the cookie
 * 6. Returns the user data
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const role: string = body.role || 'student';

    if (!['admin', 'student'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role. Use "admin" or "student".' },
        { status: 400 }
      );
    }

    const demoEmail = DEMO_EMAILS[role];
    let user = await prisma.user.findUnique({ where: { email: demoEmail } });

    if (!user) {
      user = await prisma.user.findFirst({ where: { role } });
    }

    if (!user) {
      const isAdmin = role === 'admin';
      let defaultClassId: string | null = null;
      if (role === 'student') {
        const firstClass = await prisma.class.findFirst({
          where: { isActive: true },
          orderBy: { number: 'asc' },
          select: { id: true },
        });
        defaultClassId = firstClass?.id ?? null;
      }

      user = await prisma.user.create({
        data: {
          email: demoEmail,
          name: isAdmin ? 'Demo Admin' : 'Demo Student',
          role,
          password: null,
          provider: 'demo',
          emailVerified: true,
          classId: defaultClassId,
        },
      });
    }

    const userResponse = toDoc(user) as Record<string, unknown>;
    delete userResponse.password;

    const token = await signAuthToken({
      id: user.id,
      email: user.email,
      role: user.role,
    });

    const response = NextResponse.json({
      user: userResponse,
      token,
      message: `Demo login as ${role}!`,
    });

    response.cookies.set('eduAuthToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Demo login error:', error);
    return NextResponse.json(
      { error: 'Demo login failed. Is your database connected?' },
      { status: 500 }
    );
  }
}
