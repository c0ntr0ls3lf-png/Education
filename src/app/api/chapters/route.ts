import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subjectId = searchParams.get('subjectId');
    const includeContent = searchParams.get('include') === 'content';

    const chapters = await prisma.chapter.findMany({
      where: subjectId ? { subjectId } : {},
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      include: {
        subject: {
          include: { class: true },
        },
        ...(includeContent
          ? {
              explanations: { orderBy: { order: 'asc' } },
              creativeQuestions: { orderBy: { order: 'asc' } },
              mcqQuestions: { orderBy: { order: 'asc' } },
            }
          : {}),
      },
    });
    return NextResponse.json(toDoc(chapters));
  } catch (error) {
    console.error('Error fetching chapters:', error);
    return NextResponse.json({ error: 'Failed to fetch chapters' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, slug, subjectId, description, icon, color, order, isActive, part, sections, imageUrl, imageVisible, mainBookPdfUrl, mcqPdfUrl, cqPdfUrl } = body;

    if (!name || !slug || !subjectId) {
      return NextResponse.json({ error: 'name, slug, and subjectId are required' }, { status: 400 });
    }

    const sectionsValue = Array.isArray(sections)
      ? (sections.length > 0 ? JSON.stringify(sections) : null)
      : (typeof sections === 'string' && sections.trim() ? sections.trim() : null);

    const newChapter = await prisma.chapter.create({
      data: {
        name,
        slug,
        subjectId,
        description,
        sidebarContent: body.sidebarContent,
        icon,
        color,
        imageUrl: imageUrl ?? null,
        imageVisible: imageVisible !== false,
        order: order ?? 0,
        isActive: isActive ?? true,
        part: part || null,
        sections: sectionsValue,
        mainBookPdfUrl: mainBookPdfUrl ?? null,
        mcqPdfUrl: mcqPdfUrl ?? null,
        cqPdfUrl: cqPdfUrl ?? null,
      },
    });

    return NextResponse.json(toDoc(newChapter), { status: 201 });
  } catch (error) {
    console.error('Error creating chapter:', error);
    return NextResponse.json({ error: 'Failed to create chapter' }, { status: 500 });
  }
}
