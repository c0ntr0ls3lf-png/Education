import { NextResponse } from 'next/server'
import { prisma, toDoc } from '@/lib/db'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { sourceType, questionCount, examType, difficulty, sourceIds } = body

    let title = ''
    if (sourceType === 'chapter') {
      if (sourceIds?.length > 0) {
        const chapters = await prisma.chapter.findMany({
          where: { id: { in: sourceIds } },
          include: { subject: { select: { name: true } } },
        })
        if (chapters.length > 0 && chapters[0].subject) {
          title = `${chapters.map((c) => c.name).join(', ')} - ${chapters[0].subject.name}`
        }
      }
    } else if (sourceType === 'subject') {
      if (sourceIds?.length > 0) {
        const subjects = await prisma.subject.findMany({
          where: { id: { in: sourceIds } },
          include: { class: { select: { number: true } } },
        })
        if (subjects.length > 0 && subjects[0].class) {
          title = `${subjects.map((s) => s.name).join(', ')} - Class ${subjects[0].class.number}`
        }
      }
    } else if (sourceType === 'class') {
      if (sourceIds?.length > 0) {
        const classes = await prisma.class.findMany({ where: { id: { in: sourceIds } } })
        if (classes.length > 0) {
          title = `Class ${classes.map((c) => c.number).join(', ')} Exam`
        }
      }
    }

    if (!title) {
      title = `${examType === 'mcq' ? 'MCQ' : 'Creative'} Exam - ${difficulty} - ${questionCount}Q`
    }

    const duration = examType === 'mcq'
      ? Math.ceil(questionCount * 0.8) * 60
      : Math.ceil(questionCount * 5) * 60

    let availableCount = 0
    const where: Record<string, unknown> = { isActive: true }

    if (sourceIds?.length > 0) {
      if (sourceType === 'chapter') {
        where.chapterId = { in: sourceIds }
      } else if (sourceType === 'subject') {
        const chapters = await prisma.chapter.findMany({
          where: { subjectId: { in: sourceIds } },
          select: { id: true },
        })
        where.chapterId = { in: chapters.map((c) => c.id) }
      } else if (sourceType === 'class') {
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
    }

    if (difficulty !== 'mixed') {
      where.difficulty = difficulty
    }

    if (examType === 'mcq') {
      availableCount = await prisma.mcqQuestion.count({ where: where as any })
    } else {
      availableCount = await prisma.creativeQuestion.count({ where: where as any })
    }

    const actualQuestionCount = Math.min(questionCount, availableCount)

    if (actualQuestionCount === 0) {
      return NextResponse.json({
        error: 'No questions available for the selected criteria. Please try different options.',
      }, { status: 400 })
    }

    const slug = `${examType}-${sourceType}-${difficulty}-${Date.now()}`

    const exam = await prisma.exam.create({
      data: {
        title,
        slug,
        description: `Custom ${examType === 'mcq' ? 'MCQ' : 'Creative'} exam with ${actualQuestionCount} questions`,
        type: examType,
        sourceType,
        sourceIds: JSON.stringify(sourceIds || []),
        totalQuestions: actualQuestionCount,
        marksPerQuestion: examType === 'mcq' ? 1 : 10,
        duration,
        timerPerQuestion: examType === 'mcq' ? 50 : null,
        difficulty,
        isPublic: true,
      },
    })

    return NextResponse.json({ exam: toDoc(exam), availableCount: actualQuestionCount })
  } catch (error) {
    console.error('Error generating exam:', error)
    return NextResponse.json({ error: 'Failed to generate exam' }, { status: 500 })
  }
}
