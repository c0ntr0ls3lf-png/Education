import { NextResponse } from 'next/server'
import { prisma, toDoc } from '@/lib/db'

export async function GET() {
  try {
    const attempts = await prisma.examAttempt.findMany({
      where: { status: 'completed' },
      orderBy: { completedAt: 'desc' },
      take: 10,
      include: {
        exam: {
          select: { id: true, title: true, type: true, difficulty: true, totalQuestions: true },
        },
      },
    })

    return NextResponse.json({ attempts: toDoc(attempts) })
  } catch (error) {
    console.error('Error fetching attempts:', error)
    return NextResponse.json({ error: 'Failed to fetch attempts' }, { status: 500 })
  }
}
