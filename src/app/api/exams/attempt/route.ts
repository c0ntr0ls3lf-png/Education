import { NextRequest, NextResponse } from 'next/server'
import { prisma, toDoc } from '@/lib/db'
import { getAuthUser } from '@/lib/api-auth'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { examId, answers, score, totalMarks, correctCount, wrongCount, percentage, timeTaken } = body

    if (!examId) {
      return NextResponse.json({ error: 'Exam ID is required' }, { status: 400 })
    }

    const authUser = await getAuthUser(request)
    let userId = authUser?.id
    if (!userId) {
      const demoUser = await prisma.user.upsert({
        where: { email: 'student@demo.com' },
        update: {},
        create: {
          email: 'student@demo.com',
          name: 'Demo Student',
          role: 'student',
          provider: 'demo',
          emailVerified: true,
        },
      })
      userId = demoUser.id
    }

    const attempt = await prisma.examAttempt.create({
      data: {
        examId,
        userId,
        answers: JSON.stringify(answers || {}),
        score: score || 0,
        totalMarks: totalMarks || 0,
        correctCount: correctCount || 0,
        wrongCount: wrongCount || 0,
        percentage: percentage || 0,
        timeTaken: timeTaken || 0,
        status: 'completed',
        completedAt: new Date(),
      },
    })

    const allAttempts = await prisma.examAttempt.findMany({
      where: { examId, status: 'completed' },
      orderBy: { percentage: 'desc' },
      select: { id: true },
    })
    const rank = allAttempts.findIndex((a) => a.id === attempt.id) + 1

    const updatedAttempt = await prisma.examAttempt.update({
      where: { id: attempt.id },
      data: { rank },
    })

    return NextResponse.json({ attempt: toDoc(updatedAttempt) })
  } catch (error) {
    console.error('Error submitting exam attempt:', error)
    return NextResponse.json({ error: 'Failed to submit exam' }, { status: 500 })
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const attemptId = searchParams.get('id')

    if (!attemptId) {
      return NextResponse.json({ error: 'Attempt ID is required' }, { status: 400 })
    }

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: { exam: true },
    })
    if (!attempt) {
      return NextResponse.json({ error: 'Attempt not found' }, { status: 404 })
    }

    return NextResponse.json({ attempt: toDoc(attempt) })
  } catch (error) {
    console.error('Error fetching attempt:', error)
    return NextResponse.json({ error: 'Failed to fetch attempt' }, { status: 500 })
  }
}
