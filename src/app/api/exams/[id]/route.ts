import { NextResponse } from 'next/server'
import { prisma, toDoc } from '@/lib/db'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const exam = await prisma.exam.findUnique({
      where: { id },
      include: {
        attempts: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    })
    if (!exam) {
      return NextResponse.json({ error: 'Exam not found' }, { status: 404 })
    }

    let mcqQuestions: any[] = []
    let creativeQuestions: any[] = []

    const sourceIds: string[] = JSON.parse(exam.sourceIds || '[]')

    const where: Record<string, unknown> = { isActive: true }
    if (exam.sourceType === 'chapter' && sourceIds.length > 0) {
      where.chapterId = { in: sourceIds }
    } else if (exam.sourceType === 'subject') {
      const chapters = await prisma.chapter.findMany({
        where: { subjectId: { in: sourceIds } },
        select: { id: true },
      })
      where.chapterId = { in: chapters.map((c) => c.id) }
    } else if (exam.sourceType === 'class') {
      const subjects = await prisma.subject.findMany({
        where: { classId: { in: sourceIds } },
        select: { id: true },
      })
      const chapters = await prisma.chapter.findMany({
        where: { subjectId: { in: subjects.map((s) => s.id) } },
        select: { id: true },
      })
      where.chapterId = { in: chapters.map((c) => c.id) }
    }

    if (exam.difficulty !== 'mixed') {
      where.difficulty = exam.difficulty
    }

    if (exam.type === 'mcq') {
      const allMcqs = await prisma.mcqQuestion.findMany({ where: where as any, orderBy: { order: 'asc' } })
      mcqQuestions = allMcqs.sort(() => Math.random() - 0.5).slice(0, exam.totalQuestions)
    } else {
      const allCqs = await prisma.creativeQuestion.findMany({ where: where as any, orderBy: { order: 'asc' } })
      creativeQuestions = allCqs.sort(() => Math.random() - 0.5).slice(0, exam.totalQuestions)
    }

    return NextResponse.json({
      exam: toDoc(exam),
      mcqQuestions: toDoc(mcqQuestions),
      creativeQuestions: toDoc(creativeQuestions),
    })
  } catch (error) {
    console.error('Error fetching exam:', error)
    return NextResponse.json({ error: 'Failed to fetch exam' }, { status: 500 })
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { id: _id, createdAt, updatedAt, attempts, ...rest } = body

    const updatedExam = await prisma.exam.update({ where: { id }, data: rest })
    return NextResponse.json(toDoc(updatedExam))
  } catch (error) {
    console.error('Error updating exam:', error)
    return NextResponse.json({ error: 'Failed to update exam' }, { status: 500 })
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await prisma.exam.delete({ where: { id } })
    return NextResponse.json({ message: 'Exam deleted successfully' })
  } catch (error) {
    console.error('Error deleting exam:', error)
    return NextResponse.json({ error: 'Failed to delete exam' }, { status: 500 })
  }
}
