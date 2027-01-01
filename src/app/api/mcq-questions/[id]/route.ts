import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const mcq = await prisma.mcqQuestion.findUnique({ where: { id } });
    if (!mcq) {
      return NextResponse.json({ error: 'MCQ question not found' }, { status: 404 });
    }
    return NextResponse.json(toDoc(mcq));
  } catch (error) {
    console.error('Error fetching MCQ question:', error);
    return NextResponse.json({ error: 'Failed to fetch MCQ question' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    if (!body.board_name) {
      body.board_name = body.boardName || body.board || null;
    }

    if (!body.question && body.mcqType === 'stem_based' && body.stem) {
      body.question = body.stem;
    }

    let finalExamYear: number | null = null;
    const rawYear =
      body.exam_year !== undefined && body.exam_year !== null && body.exam_year !== ''
        ? body.exam_year
        : body.questionYear !== undefined && body.questionYear !== null && body.questionYear !== ''
        ? body.questionYear
        : null;
    if (rawYear !== null) {
      const parsed = parseInt(String(rawYear), 10);
      if (!isNaN(parsed)) {
        finalExamYear = parsed;
      }
    }

    const exam_year = finalExamYear ?? new Date().getFullYear();

    const {
      id: _id,
      createdAt,
      updatedAt,
      chapter,
      boardName: _bn,
      board: _b,
      questionYear: _qy,
      year: _y,
      schoolName: _sn,
      ...rest
    } = body;

    const updated = await prisma.mcqQuestion.update({
      where: { id },
      data: {
        ...rest,
        exam_year,
      },
    });
    return NextResponse.json(toDoc(updated));
  } catch (error) {
    console.error('Error updating MCQ question:', error);
    return NextResponse.json({ error: 'Failed to update MCQ question' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.mcqQuestion.delete({ where: { id } });
    return NextResponse.json({ message: 'MCQ question deleted successfully' });
  } catch (error) {
    console.error('Error deleting MCQ question:', error);
    return NextResponse.json({ error: 'Failed to delete MCQ question' }, { status: 500 });
  }
}
