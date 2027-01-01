import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';
import { getAuthUser } from '@/lib/api-auth';

export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);

    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const entityType = searchParams.get('entityType');

    const where: Record<string, any> = {};

    if (authUser.role === 'admin') {
      if (status) where.status = status;
      if (entityType) where.entityType = entityType;
    } else if (authUser.role === 'teacher') {
      where.teacherId = authUser.id;
      if (status) where.status = status;
      if (entityType) where.entityType = entityType;
    } else {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const changes = await prisma.pendingChange.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(toDoc(changes));
  } catch (error) {
    console.error('Error fetching pending changes:', error);
    return NextResponse.json({ error: 'Failed to fetch pending changes' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);

    if (!authUser || (authUser.role !== 'teacher' && authUser.role !== 'admin')) {
      return NextResponse.json({ error: 'Unauthorized or Forbidden' }, { status: 401 });
    }

    const body = await request.json();
    const { entityType, entityId, action, data } = body;

    if (!entityType || !action || !data) {
      return NextResponse.json({ error: 'entityType, action, and data are required' }, { status: 400 });
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { name: true },
    });
    const teacherName = dbUser?.name || authUser.email || 'Teacher';

    const newPendingChange = await prisma.pendingChange.create({
      data: {
        teacherId: authUser.id,
        teacherName,
        entityType,
        entityId: entityId || null,
        action,
        data,
        status: 'pending',
        isLocked: false,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: authUser.id,
        userName: teacherName,
        userRole: authUser.role,
        action: `${action === 'create' ? 'Submitted new' : 'Submitted edit for'} ${entityType}`,
        entityType,
        entityId: entityId || newPendingChange.id,
        status: 'pending',
      },
    });

    return NextResponse.json(toDoc(newPendingChange), { status: 201 });
  } catch (error) {
    console.error('Error creating pending change:', error);
    return NextResponse.json({ error: 'Failed to submit pending change' }, { status: 500 });
  }
}
