import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const sourceType = searchParams.get('sourceType');
    const isPublic = searchParams.get('isPublic');

    const where: Record<string, unknown> = {};
    if (type) where.type = type;
    if (sourceType) where.sourceType = sourceType;
    if (isPublic !== null && isPublic !== undefined) where.isPublic = isPublic === 'true';

    const exams = await prisma.exam.findMany({
      where: where as any,
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
      include: {
        _count: {
          select: { attempts: true },
        },
      },
    });

    return NextResponse.json(toDoc(exams));
  } catch (error) {
    console.error('Error fetching exams:', error);
    return NextResponse.json({ error: 'Failed to fetch exams' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, slug, description, type, sourceType, sourceIds, totalQuestions, marksPerQuestion, duration, timerPerQuestion, difficulty, isPublic, createdBy, order, isActive } = body;

    if (!title || !slug || !type || !sourceType || !sourceIds || !totalQuestions || !duration) {
      return NextResponse.json(
        { error: 'title, slug, type, sourceType, sourceIds, totalQuestions, and duration are required' },
        { status: 400 }
      );
    }

    const newExam = await prisma.exam.create({
      data: {
        title,
        slug,
        description,
        type,
        sourceType,
        sourceIds,
        totalQuestions,
        marksPerQuestion: marksPerQuestion ?? 1,
        duration,
        timerPerQuestion,
        difficulty: difficulty ?? 'mixed',
        isPublic: isPublic ?? true,
        createdBy,
        order: order ?? 0,
        isActive: isActive ?? true,
      },
    });

    return NextResponse.json(toDoc(newExam), { status: 201 });
  } catch (error) {
    console.error('Error creating exam:', error);
    return NextResponse.json({ error: 'Failed to create exam' }, { status: 500 });
  }
}
