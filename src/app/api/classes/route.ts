export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';
import { requireTeacherOrAdmin } from '@/lib/api-auth';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeSubjects = searchParams.get('include') === 'subjects';
    const categoryId = searchParams.get('categoryId');

    const where: Record<string, any> = {};
    if (categoryId && categoryId !== 'all') {
      where.categoryId = categoryId;
    }

    const classes = await prisma.class.findMany({
      where,
      orderBy: { number: 'asc' },
      ...(includeSubjects
        ? {
            include: {
              subjects: {
                orderBy: { order: 'asc' },
              },
            },
          }
        : {}),
    });

    return NextResponse.json(toDoc(classes));
  } catch (error) {
    console.error('Error fetching classes:', error);
    return NextResponse.json({ error: 'Failed to fetch classes' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await requireTeacherOrAdmin(request);
    if (authResult instanceof NextResponse) return authResult;

    const body = await request.json();
    const { name, slug, number, description, icon, color, order, isActive, categoryId, subcategoryId } = body;

    if (!name || !slug || number === undefined) {
      return NextResponse.json({ error: 'name, slug, and number are required' }, { status: 400 });
    }

    const newClass = await prisma.class.create({
      data: {
        name,
        slug,
        number,
        description,
        icon,
        color,
        order: order ?? 0,
        isActive: isActive ?? true,
        categoryId: categoryId || null,
        subcategoryId: subcategoryId || null,
      },
    });

    return NextResponse.json(toDoc(newClass), { status: 201 });
  } catch (error) {
    console.error('Error creating class:', error);
    return NextResponse.json({ error: 'Failed to create class' }, { status: 500 });
  }
}
