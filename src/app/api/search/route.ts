import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q');

    if (!q || q.trim().length === 0) {
      return NextResponse.json({ classes: [], subjects: [], chapters: [] });
    }

    const searchTerm = q.trim();

    const [classes, subjects, chapters] = await Promise.all([
      prisma.class.findMany({
        where: {
          isActive: true,
          OR: [
            { name: { contains: searchTerm, mode: 'insensitive' } },
            { description: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        take: 10,
      }),

      prisma.subject.findMany({
        where: {
          isActive: true,
          OR: [
            { name: { contains: searchTerm, mode: 'insensitive' } },
            { description: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        take: 10,
        include: {
          class: { select: { id: true, name: true, slug: true } },
        },
      }),

      prisma.chapter.findMany({
        where: {
          isActive: true,
          OR: [
            { name: { contains: searchTerm, mode: 'insensitive' } },
            { description: { contains: searchTerm, mode: 'insensitive' } },
          ],
        },
        take: 10,
        include: {
          subject: { select: { id: true, name: true, slug: true, classId: true } },
        },
      }),
    ]);

    return NextResponse.json({
      classes: toDoc(classes),
      subjects: toDoc(subjects),
      chapters: toDoc(chapters),
    });
  } catch (error) {
    console.error('Error searching:', error);
    return NextResponse.json({ error: 'Failed to search' }, { status: 500 });
  }
}
