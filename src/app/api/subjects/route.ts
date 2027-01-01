import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const classId = searchParams.get('classId');
    const includeChapters = searchParams.get('include') === 'chapters';

    const subjects = await prisma.subject.findMany({
      where: classId ? { classId } : {},
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      include: {
        class: true,
        ...(includeChapters
          ? { chapters: { orderBy: [{ order: 'asc' }, { name: 'asc' }] } }
          : {}),
      },
    });
    return NextResponse.json(toDoc(subjects));
  } catch (error) {
    console.error('Error fetching subjects:', error);
    return NextResponse.json({ error: 'Failed to fetch subjects' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, slug, classId, description, icon, color, order, isActive, parts, categoryId, subcategoryId } = body;

    if (!name || !slug || !classId) {
      return NextResponse.json({ error: 'name, slug, and classId are required' }, { status: 400 });
    }

    const partsValue = Array.isArray(parts)
      ? (parts.length > 0 ? JSON.stringify(parts) : null)
      : (typeof parts === 'string' && parts.trim() ? parts.trim() : null);

    const newSubject = await prisma.subject.create({
      data: {
        name,
        slug,
        classId,
        description,
        icon,
        color,
        order: order ?? 0,
        isActive: isActive ?? true,
        parts: partsValue,
        categoryId: categoryId || null,
        subcategoryId: subcategoryId || null,
      },
    });

    return NextResponse.json(toDoc(newSubject), { status: 201 });
  } catch (error) {
    console.error('Error creating subject:', error);
    return NextResponse.json({ error: 'Failed to create subject' }, { status: 500 });
  }
}
