import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';
import { buildQuestionFilters, sortQuestionsByPriority } from '@/lib/query-helpers';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const includeContent = searchParams.get('include') === 'content';
    const board = searchParams.get('board');
    const year = searchParams.get('year');

    const chapter = await prisma.chapter.findUnique({ where: { id } });
    if (!chapter) {
      return NextResponse.json({ error: 'Chapter not found' }, { status: 404 });
    }

    if (includeContent) {
      const questionWhere = buildQuestionFilters({ chapterId: id, board, year });

      const [explanations, rawCqs, rawMcqs, totalCqCount, totalMcqCount] = await Promise.all([
        prisma.explanation.findMany({ where: { chapterId: id }, orderBy: { order: 'asc' } }),
        prisma.creativeQuestion.findMany({ where: questionWhere as any }),
        prisma.mcqQuestion.findMany({ where: questionWhere as any }),
        prisma.creativeQuestion.count({ where: { chapterId: id } }),
        prisma.mcqQuestion.count({ where: { chapterId: id } }),
      ]);
      const cqs = sortQuestionsByPriority(rawCqs);
      const mcqs = sortQuestionsByPriority(rawMcqs);
      return NextResponse.json(
        toDoc({
          ...chapter,
          explanations,
          creativeQuestions: cqs,
          mcqQuestions: mcqs,
          totalCqCount,
          totalMcqCount,
        })
      );
    }

    return NextResponse.json(toDoc(chapter));
  } catch (error) {
    console.error('Error fetching chapter:', error);
    return NextResponse.json({ error: 'Failed to fetch chapter' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { id: _, createdAt, updatedAt, ...updateData } = body;

    const updatedChapter = await prisma.chapter.update({
      where: { id },
      data: {
        ...(updateData.name !== undefined && { name: updateData.name }),
        ...(updateData.slug !== undefined && { slug: updateData.slug }),
        ...(updateData.subjectId !== undefined && { subjectId: updateData.subjectId }),
        ...(updateData.description !== undefined && { description: updateData.description }),
        ...(updateData.sidebarContent !== undefined && { sidebarContent: updateData.sidebarContent }),
        ...(updateData.icon !== undefined && { icon: updateData.icon }),
        ...(updateData.color !== undefined && { color: updateData.color }),
        ...(updateData.imageUrl !== undefined && { imageUrl: updateData.imageUrl }),
        ...(updateData.imageVisible !== undefined && { imageVisible: updateData.imageVisible }),
        ...(updateData.order !== undefined && { order: updateData.order }),
        ...(updateData.isActive !== undefined && { isActive: updateData.isActive }),
        ...(updateData.part !== undefined && { part: updateData.part || null }),
        ...('sections' in updateData && {
          sections: Array.isArray(updateData.sections)
            ? (updateData.sections.length > 0 ? JSON.stringify(updateData.sections) : null)
            : (typeof updateData.sections === 'string' && updateData.sections.trim() ? updateData.sections.trim() : null),
        }),
        ...(updateData.mainBookPdfUrl !== undefined && { mainBookPdfUrl: updateData.mainBookPdfUrl }),
        ...(updateData.mcqPdfUrl !== undefined && { mcqPdfUrl: updateData.mcqPdfUrl }),
        ...(updateData.cqPdfUrl !== undefined && { cqPdfUrl: updateData.cqPdfUrl }),
      },
    });

    return NextResponse.json(toDoc(updatedChapter));
  } catch (error) {
    console.error('Error updating chapter:', error);
    return NextResponse.json({ error: 'Failed to update chapter' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.chapter.delete({ where: { id } });
    return NextResponse.json({ message: 'Chapter deleted successfully' });
  } catch (error) {
    console.error('Error deleting chapter:', error);
    return NextResponse.json({ error: 'Failed to delete chapter' }, { status: 500 });
  }
}
