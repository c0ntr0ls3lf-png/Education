import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(_request: NextRequest) {
  try {
    const [mcqBoards, creativeBoards, mcqYears, creativeYears] = await Promise.all([
      prisma.mcqQuestion.findMany({ where: { board_name: { not: null } }, distinct: ['board_name'], select: { board_name: true } }),
      prisma.creativeQuestion.findMany({ where: { board_name: { not: null } }, distinct: ['board_name'], select: { board_name: true } }),
      prisma.mcqQuestion.findMany({ where: { exam_year: { not: null } }, distinct: ['exam_year'], select: { exam_year: true } }),
      prisma.creativeQuestion.findMany({ where: { exam_year: { not: null } }, distinct: ['exam_year'], select: { exam_year: true } }),
    ]);

    const boardsSet = new Set<string>();
    [...mcqBoards, ...creativeBoards].forEach((b) => {
      if (b.board_name && b.board_name.trim().length > 0) {
        boardsSet.add(b.board_name.trim());
      }
    });
    const boards = Array.from(boardsSet).sort((a, b) => a.localeCompare(b));

    const yearsSet = new Set<number>();
    [...mcqYears, ...creativeYears].forEach((y) => {
      if (y.exam_year != null) {
        yearsSet.add(y.exam_year);
      }
    });
    const years = Array.from(yearsSet)
      .sort((a, b) => b - a)
      .map(y => String(y));

    return NextResponse.json({ boards, years });
  } catch (error) {
    console.error('Error fetching question filters:', error);
    return NextResponse.json({ error: 'Failed to fetch filters' }, { status: 500 });
  }
}
