import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';
import { createHash } from 'crypto';

function hashPassword(password: string): string {
  return createHash('sha256').update(password + 'edulms_salt').digest('hex');
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { id: _, createdAt, updatedAt, password, ...updateData } = body;

    const data: Record<string, unknown> = {};
    if (updateData.name !== undefined) data.name = updateData.name;
    if (updateData.email !== undefined) data.email = updateData.email;
    if (updateData.role !== undefined) data.role = updateData.role;
    if (updateData.phone !== undefined) data.phone = updateData.phone;
    if (updateData.classId !== undefined) data.classId = updateData.classId;
    if (updateData.image !== undefined) data.image = updateData.image;
    if (updateData.selectedCategoryId !== undefined) data.selectedCategoryId = updateData.selectedCategoryId;
    if (updateData.isProfileComplete !== undefined) data.isProfileComplete = updateData.isProfileComplete;

    if (updateData.username !== undefined) {
      const username = updateData.username?.trim();
      if (username) {
        const existing = await prisma.user.findFirst({
          where: { username, id: { not: id } },
          select: { id: true },
        });
        if (existing) {
          return NextResponse.json({ error: 'Username is already taken' }, { status: 409 });
        }
        const reserved = ['about', 'contact', 'class', 'dashboard', 'profile', 'admin', 'exam', 'login', 'register', 'api', 't'];
        if (reserved.includes(username.toLowerCase())) {
          return NextResponse.json({ error: 'This username is reserved' }, { status: 400 });
        }
        data.username = username;
      } else {
        data.username = null;
      }
    }

    if (password && typeof password === 'string' && password.length > 0) {
      data.password = hashPassword(password);
    }

    const updatedUser = await prisma.user
      .update({
        where: { id },
        data: data as any,
      })
      .catch(() => null);

    if (!updatedUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const userObj = toDoc(updatedUser) as Record<string, unknown>;
    delete userObj.password;
    return NextResponse.json(userObj);
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const deletedUser = await prisma.user.delete({ where: { id } }).catch(() => null);
    if (!deletedUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json({ error: 'Failed to delete user' }, { status: 500 });
  }
}
