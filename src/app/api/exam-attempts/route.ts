import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const examId = searchParams.get('examId');
    const status = searchParams.get('status');

    const where: Record<string, unknown> = {};
    if (userId) where.userId = userId;
    if (examId) where.examId = examId;
    if (status) where.status = status;

    const attempts = await prisma.examAttempt.findMany({
      where: where as any,
      orderBy: { createdAt: 'desc' },
      include: {
        exam: { select: { id: true, title: true, type: true, duration: true, totalQuestions: true } },
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json(toDoc(attempts));
  } catch (error) {
    console.error('Error fetching exam attempts:', error);
    return NextResponse.json({ error: 'Failed to fetch exam attempts' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { examId, userId, answers, score, totalMarks, correctCount, wrongCount, percentage, timeTaken, rank, status, completedAt } = body;

    if (!examId || !userId || !answers) {
      return NextResponse.json({ error: 'examId, userId, and answers are required' }, { status: 400 });
    }

    const newAttempt = await prisma.examAttempt.create({
      data: {
        examId,
        userId,
        answers,
        score: score ?? 0,
        totalMarks: totalMarks ?? 0,
        correctCount: correctCount ?? 0,
        wrongCount: wrongCount ?? 0,
        percentage: percentage ?? 0,
        timeTaken: timeTaken ?? 0,
        rank,
        status: status ?? 'in_progress',
        completedAt: completedAt ? new Date(completedAt) : undefined,
      },
    });

    return NextResponse.json(toDoc(newAttempt), { status: 201 });
  } catch (error) {
    console.error('Error creating exam attempt:', error);
    return NextResponse.json({ error: 'Failed to create exam attempt' }, { status: 500 });
  }
}
