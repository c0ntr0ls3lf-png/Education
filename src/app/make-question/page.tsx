import QuestionPaperBuilder from '@/components/admin/QuestionPaperBuilder'
import { prisma, toDoc } from '@/lib/db'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Make Question | Teacher Corner - EduLMS',
  description: 'Create printable board & school exam question papers from our question bank.',
}

export default async function MakeQuestionPage() {
  const [rawClasses, rawSubjects] = await Promise.all([
    prisma.class.findMany({
      where: { isActive: true },
      orderBy: { number: 'asc' },
      select: { id: true, name: true, slug: true },
    }),
    prisma.subject.findMany({
      where: { isActive: true },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, slug: true, classId: true },
    }),
  ])

  const classes = toDoc<Array<{ id: string; name: string; slug: string }>>(rawClasses)
  const subjects = toDoc<Array<{ id: string; name: string; slug: string; classId: string }>>(rawSubjects)

  return (
    <main className="min-h-screen bg-gray-50/50 dark:bg-gray-950 font-sans">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-3 pb-10">
        <QuestionPaperBuilder classes={classes} subjects={subjects} />
      </div>
    </main>
  )
}
