import { NextResponse } from 'next/server'
import { prisma, toDoc } from '@/lib/db'

export async function GET() {
  try {
    const classes = await prisma.class.findMany({
      where: { isActive: true },
      orderBy: { number: 'asc' },
      include: {
        subjects: {
          where: { isActive: true },
          orderBy: { order: 'asc' },
          include: {
            chapters: {
              where: { isActive: true },
              orderBy: { order: 'asc' },
              include: {
                _count: {
                  select: {
                    mcqQuestions: { where: { isActive: true } },
                    creativeQuestions: { where: { isActive: true } },
                  },
                },
              },
            },
            _count: {
              select: { chapters: { where: { isActive: true } } },
            },
          },
        },
        _count: {
          select: { subjects: { where: { isActive: true } } },
        },
      },
    })

    return NextResponse.json({ classes: toDoc(classes) })
  } catch (error) {
    console.error('Error fetching academic structure:', error)
    return NextResponse.json({ error: 'Failed to fetch academic structure' }, { status: 500 })
  }
}
