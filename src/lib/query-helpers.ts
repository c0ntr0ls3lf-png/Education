/**
 * Common query helpers for PostgreSQL / Prisma API routes
 */

export interface QuestionFilters {
  chapterId?: string | null;
  difficulty?: string | null;
  board?: string | null;
  year?: string | null;
}

export function buildQuestionFilters(filters: QuestionFilters): Record<string, unknown> {
  const where: Record<string, unknown> = {};

  if (filters.chapterId) where.chapterId = filters.chapterId;
  if (filters.difficulty) where.difficulty = filters.difficulty;

  if (filters.board && filters.board !== 'all') {
    where.board_name = {
      equals: filters.board.replace(/-/g, ' '),
      mode: 'insensitive',
    };
  }

  if (filters.year && filters.year !== 'all') {
    const parsedYear = parseInt(filters.year, 10);
    if (!isNaN(parsedYear)) {
      where.exam_year = parsedYear;
    }
  }

  return where;
}

const SOURCE_PRIORITY: Record<string, number> = {
  board: 2,
  school: 3,
  model_test: 4,
};

/**
 * Sorts questions by source priority (current-year board -> board -> school -> model_test -> custom),
 * then descending exam_year, then ascending order.
 */
export function sortQuestionsByPriority<
  T extends { sourceType?: string | null; exam_year?: number | null; order?: number | null }
>(items: T[]): T[] {
  const currentYear = new Date().getFullYear();
  const priority = (item: T) => {
    if (item.sourceType === 'board' && item.exam_year === currentYear) return 1;
    return (item.sourceType && SOURCE_PRIORITY[item.sourceType]) || 5;
  };
  return [...items].sort((a, b) => {
    const pDiff = priority(a) - priority(b);
    if (pDiff !== 0) return pDiff;
    const yDiff = (b.exam_year ?? 0) - (a.exam_year ?? 0);
    if (yDiff !== 0) return yDiff;
    return (a.order ?? 0) - (b.order ?? 0);
  });
}

export interface QuestionMetadata {
  board?: string | null;
  boardName?: string | null;
  board_name?: string | null;
  year?: string | null;
  questionYear?: string | null;
  exam_year?: string | number | null;
  sourceType?: string | null;
}

export function normalizeQuestionMetadata(metadata: QuestionMetadata) {
  const finalBoardName = metadata.board_name || metadata.boardName || metadata.board || null;

  let finalExamYear: number | null = null;
  const rawYear =
    metadata.exam_year !== undefined && metadata.exam_year !== null && metadata.exam_year !== ''
      ? metadata.exam_year
      : metadata.questionYear !== undefined && metadata.questionYear !== null && metadata.questionYear !== ''
      ? metadata.questionYear
      : null;

  if (rawYear !== null) {
    const parsed = parseInt(String(rawYear), 10);
    if (!isNaN(parsed)) {
      finalExamYear = parsed;
    }
  }

  // Auto Current Year Support: If year is empty
  if (!finalExamYear) {
    finalExamYear = new Date().getFullYear();
  }

  return {
    board_name: finalBoardName,
    exam_year: finalExamYear,
    sourceType: metadata.sourceType || 'custom',
  };
}
