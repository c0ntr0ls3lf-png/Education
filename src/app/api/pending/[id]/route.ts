import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';
import { getAuthUser } from '@/lib/api-auth';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUser(request);

    if (!authUser || authUser.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized. Admin role required.' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const { action, note } = body;

    if (!['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action. Must be "approve" or "reject".' }, { status: 400 });
    }

    const pendingChange = await prisma.pendingChange.findUnique({ where: { id } });
    if (!pendingChange) {
      return NextResponse.json({ error: 'Pending change not found' }, { status: 404 });
    }

    if (pendingChange.status !== 'pending') {
      return NextResponse.json({ error: 'Change has already been processed' }, { status: 400 });
    }

    const adminUser = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: { name: true },
    });
    const adminName = adminUser?.name || authUser.email || 'Admin';

    let updatedPending = pendingChange;

    if (action === 'approve') {
      let finalEntityId = pendingChange.entityId;
      const type = pendingChange.entityType;
      const data = (pendingChange.data || {}) as Record<string, any>;

      if (pendingChange.action === 'create') {
        let createdDoc: { id: string } | null = null;
        switch (type) {
          case 'class':
            createdDoc = await prisma.class.create({ data: data as any });
            break;
          case 'subject':
            createdDoc = await prisma.subject.create({ data: data as any });
            break;
          case 'chapter':
            createdDoc = await prisma.chapter.create({ data: data as any });
            break;
          case 'mcq':
            createdDoc = await prisma.mcqQuestion.create({ data: data as any });
            break;
          case 'cq':
            createdDoc = await prisma.creativeQuestion.create({ data: data as any });
            break;
          case 'explanation':
            createdDoc = await prisma.explanation.create({ data: data as any });
            break;
          default:
            return NextResponse.json({ error: `Unsupported entity type for creation: ${type}` }, { status: 400 });
        }
        if (createdDoc) {
          finalEntityId = createdDoc.id;
        }
      } else if (pendingChange.action === 'update') {
        if (!finalEntityId) {
          return NextResponse.json({ error: 'entityId is required for updates' }, { status: 400 });
        }

        switch (type) {
          case 'class':
            await prisma.class.update({ where: { id: finalEntityId }, data: data as any });
            break;
          case 'subject':
            await prisma.subject.update({ where: { id: finalEntityId }, data: data as any });
            break;
          case 'chapter':
            await prisma.chapter.update({ where: { id: finalEntityId }, data: data as any });
            break;
          case 'mcq':
            await prisma.mcqQuestion.update({ where: { id: finalEntityId }, data: data as any });
            break;
          case 'cq':
            await prisma.creativeQuestion.update({ where: { id: finalEntityId }, data: data as any });
            break;
          case 'explanation':
            await prisma.explanation.update({ where: { id: finalEntityId }, data: data as any });
            break;
          case 'class_change':
            await prisma.user.update({
              where: { id: pendingChange.teacherId },
              data: {
                classId: data.newClassId,
                selectedCategoryId: data.newCategoryId,
              },
            });
            break;
          default:
            return NextResponse.json({ error: `Unsupported entity type for updates: ${type}` }, { status: 400 });
        }
      }

      updatedPending = await prisma.pendingChange.update({
        where: { id },
        data: {
          entityId: finalEntityId,
          status: 'approved',
          isLocked: true,
          reviewedBy: authUser.id,
          reviewNote: note || 'Approved by Admin',
        },
      });

      await prisma.notification.create({
        data: {
          userId: pendingChange.teacherId,
          title: 'Submission Approved',
          message: `Your request to ${pendingChange.action} ${type} has been approved.`,
          type: 'approval',
          link: type === 'class_change' ? '/dashboard' : `/t/${pendingChange.teacherName}`,
        },
      });

      await prisma.activityLog.create({
        data: {
          userId: authUser.id,
          userName: adminName,
          userRole: 'admin',
          action: `Approved ${pendingChange.action} of ${type}`,
          entityType: type,
          entityId: finalEntityId || pendingChange.id,
          status: 'approved',
        },
      });
    } else {
      const reviewNote = note || 'Rejected by Admin';
      updatedPending = await prisma.pendingChange.update({
        where: { id },
        data: {
          status: 'rejected',
          reviewedBy: authUser.id,
          reviewNote,
        },
      });

      await prisma.notification.create({
        data: {
          userId: pendingChange.teacherId,
          title: 'Submission Rejected',
          message: `Your request to ${pendingChange.action} ${pendingChange.entityType} was rejected. Reason: ${reviewNote}`,
          type: 'rejection',
          link: '#',
        },
      });

      await prisma.activityLog.create({
        data: {
          userId: authUser.id,
          userName: adminName,
          userRole: 'admin',
          action: `Rejected ${pendingChange.action} of ${pendingChange.entityType}`,
          entityType: pendingChange.entityType,
          entityId: pendingChange.entityId || pendingChange.id,
          status: 'rejected',
        },
      });
    }

    return NextResponse.json(toDoc(updatedPending));
  } catch (error) {
    console.error('Error processing pending change:', error);
    return NextResponse.json({ error: 'Failed to process pending change' }, { status: 500 });
  }
}
