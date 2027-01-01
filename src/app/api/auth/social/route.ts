import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';
import { signAuthToken } from '@/lib/auth-cookie';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { provider, name, email, providerId, image } = body;

    if (!provider || !name || !email) {
      return NextResponse.json(
        { error: 'Provider, name, and email are required' },
        { status: 400 }
      );
    }

    if (!['google', 'facebook'].includes(provider)) {
      return NextResponse.json(
        { error: 'Unsupported provider' },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      const updatedUser = await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          provider,
          providerId: providerId || existingUser.providerId,
          image: image || existingUser.image,
          name: name || existingUser.name,
          emailVerified: true,
        },
      });

      const userResponse = toDoc(updatedUser) as Record<string, unknown>;
      delete userResponse.password;

      const token = await signAuthToken({ id: updatedUser.id, email: updatedUser.email, role: updatedUser.role });

      const response = NextResponse.json({
        user: userResponse,
        token,
        isNew: false,
        message: `Welcome back, ${updatedUser.name}!`,
      });

      response.cookies.set('eduAuthToken', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 7,
        path: '/',
      });

      return response;
    }

    const newUser = await prisma.user.create({
      data: {
        email,
        name,
        image: image || null,
        provider,
        providerId: providerId || `${provider}_${Date.now()}`,
        role: 'student',
        emailVerified: true,
        password: null,
      },
    });

    const newUserDoc = toDoc(newUser) as Record<string, unknown>;
    delete newUserDoc.password;

    const token = await signAuthToken({ id: newUser.id, email: newUser.email, role: newUser.role });

    const response = NextResponse.json({
      user: newUserDoc,
      token,
      isNew: true,
      message: `Welcome to EduLMS, ${newUser.name}!`,
    });

    response.cookies.set('eduAuthToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Social login error:', error);
    return NextResponse.json(
      { error: 'Failed to authenticate with social provider' },
      { status: 500 }
    );
  }
}
