import { GraduationCap } from 'lucide-react'
import { AdBanner } from '@/components/shared/AdBanner'
import ClassSearchClient from './ClassSearchClient'
import { prisma, toDoc } from '@/lib/db'

// ─── Types ──────────────────────────────────────────────
interface ClassItem {
  id: string
  name: string
  slug: string
  number: number
  description?: string | null
  icon?: string | null
  color?: string | null
  subjects: Array<{ id: string; name: string }>
}

// ─── Helper ─────────────────────────────────────────────
async function fetchClasses(): Promise<ClassItem[]> {
  try {
    const classes = await prisma.class.findMany({
      where: { isActive: true },
      orderBy: { number: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        number: true,
        description: true,
        icon: true,
        color: true,
        subjects: {
          where: { isActive: true },
          orderBy: { order: 'asc' },
          select: { id: true, name: true },
        },
      },
    })

    return toDoc<ClassItem[]>(classes)
  } catch (err) {
    console.error('fetchClasses direct DB error:', err)
    return []
  }
}

// ─── Metadata ───────────────────────────────────────────
export const metadata = {
  title: 'Choose Your Class | EduLearn',
  description: 'Browse all classes from Class 1 to Class 12. Find subjects, chapters, and study materials for your class.',
}

// ─── Page ───────────────────────────────────────────────
export default async function ClassListingPage() {
  const classes = await fetchClasses()

  return (
    <main className="min-h-screen bg-white dark:bg-gray-950">
      {/* Simple Header — matches Class > Subject page */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex items-center gap-3 mb-2">
          <div className="h-10 w-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
            <GraduationCap className="h-5 w-5" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            All Classes
          </h1>
        </div>
        <p className="text-gray-500 dark:text-gray-400 text-base ml-[52px]">
          Select your class to explore subjects and study materials
        </p>
      </div>

      {/* Search + Grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16">
        <ClassSearchClient classes={classes} />

        {/* Ad Banner between sections */}
        <div className="mt-8">
          <AdBanner location="content" />
        </div>
      </section>

      {/* Bottom Ad */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-10">
        <AdBanner location="footer" />
      </section>
    </main>
  )
}
