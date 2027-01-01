import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  BookOpen,
  ArrowRight,
  Atom,
  Calculator,
  FlaskConical,
  Globe,
  Languages,
  Microscope,
  Monitor,
  Leaf,
  type LucideIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Breadcrumbs } from '@/components/shared/Breadcrumbs'
import { parseSubjectParts } from '@/lib/subject-utils'
import { prisma, toDoc } from '@/lib/db'

export const dynamic = 'force-dynamic'
export const revalidate = 60

// ─── Types ──────────────────────────────────────────────
interface ChapterItem {
  id: string
  name: string
  slug: string
  subjectId: string
  description?: string | null
  icon?: string | null
  color?: string | null
  part?: string | null
  order: number
  _count?: {
    explanations: number
    creativeQuestions: number
    mcqQuestions: number
  }
}

interface SubjectData {
  id: string
  name: string
  slug: string
  classId: string
  description?: string | null
  icon?: string | null
  color?: string | null
  parts?: string | null
  chapters: ChapterItem[]
  class: { id: string; name: string; slug: string }
}

// ─── Subject Gradients ─────────────────────────────────
const subjectGradientMap: Record<string, string> = {
  physics: 'from-indigo-500 to-purple-700',
  math: 'from-emerald-500 to-teal-700',
  mathematics: 'from-emerald-500 to-teal-700',
  chemistry: 'from-orange-500 to-red-600',
  geography: 'from-green-500 to-emerald-700',
  english: 'from-rose-500 to-pink-700',
  biology: 'from-teal-500 to-cyan-700',
  ict: 'from-slate-500 to-gray-700',
  computer: 'from-slate-500 to-gray-700',
  science: 'from-lime-500 to-green-700',
  bangla: 'from-amber-500 to-orange-700',
  bengali: 'from-amber-500 to-orange-700',
  history: 'from-yellow-500 to-amber-700',
  social: 'from-violet-500 to-purple-700',
  hindi: 'from-amber-500 to-orange-700',
  evs: 'from-cyan-500 to-sky-700',
}

const subjectIconMap: Record<string, LucideIcon> = {
  physics: Atom,
  math: Calculator,
  mathematics: Calculator,
  chemistry: FlaskConical,
  geography: Globe,
  english: Languages,
  biology: Microscope,
  ict: Monitor,
  computer: Monitor,
  science: Microscope,
  botany: Leaf,
  zoology: Leaf,
}

function getSubjectGradient(slug: string): string {
  const key = slug.toLowerCase()
  for (const [pattern, gradient] of Object.entries(subjectGradientMap)) {
    if (key.includes(pattern)) return gradient
  }
  return 'from-emerald-500 to-teal-700'
}

function getSubjectIcon(slug: string): LucideIcon {
  const key = slug.toLowerCase()
  for (const [pattern, icon] of Object.entries(subjectIconMap)) {
    if (key.includes(pattern)) return icon
  }
  return BookOpen
}

function renderSubjectIcon(slug: string, className: string) {
  const IconComponent = getSubjectIcon(slug)
  return <IconComponent className={className} />
}

// ─── Helpers ────────────────────────────────────────────
async function fetchSubjectWithChapters(
  classSlug: string,
  subjectSlug: string
): Promise<{ subject: SubjectData; classData: { id: string; name: string; slug: string } } | null> {
  try {
    const decodedClassSlug = decodeURIComponent(classSlug)
    const decodedSubjectSlug = decodeURIComponent(subjectSlug)

    const cls = await prisma.class.findFirst({
      where: { slug: decodedClassSlug, isActive: true },
      select: { id: true, name: true, slug: true },
    })
    if (!cls) return null

    const subject = await prisma.subject.findFirst({
      where: { classId: cls.id, slug: decodedSubjectSlug, isActive: true },
      select: { id: true, name: true, slug: true, classId: true, description: true, icon: true, color: true, parts: true },
    })
    if (!subject) return null

    const chapters = await prisma.chapter.findMany({
      where: { subjectId: subject.id, isActive: true },
      orderBy: { order: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        subjectId: true,
        description: true,
        icon: true,
        color: true,
        part: true,
        order: true,
        _count: {
          select: {
            explanations: true,
            creativeQuestions: true,
            mcqQuestions: true,
          },
        },
      },
    })

    const classData = {
      id: cls.id,
      name: cls.name,
      slug: cls.slug,
    }

    return toDoc<{ subject: SubjectData; classData: { id: string; name: string; slug: string } }>({
      subject: {
        ...subject,
        chapters,
        class: classData,
      },
      classData,
    })
  } catch (err) {
    console.error('fetchSubjectWithChapters direct DB error:', err)
    return null
  }
}

// ─── Metadata ───────────────────────────────────────────
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; subjectSlug: string }>
}) {
  const { slug, subjectSlug } = await params
  const data = await fetchSubjectWithChapters(slug, subjectSlug)
  if (!data) {
    return { title: 'Subject Not Found | EduLMS' }
  }
  return {
    title: `${data.subject.name} - ${data.classData.name} | EduLMS`,
    description: data.subject.description || `Explore chapters of ${data.subject.name} for ${data.classData.name}`,
  }
}

// ─── Page ───────────────────────────────────────────────
export default async function SubjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; subjectSlug: string }>
  searchParams: Promise<{ part?: string }>
}) {
  const { slug, subjectSlug } = await params
  const { part: activePart } = await searchParams
  const data = await fetchSubjectWithChapters(slug, subjectSlug)

  if (!data) {
    notFound()
  }

  const { subject, classData } = data
  const gradient = getSubjectGradient(subject.slug)
  const parts = parseSubjectParts(subject.parts)
  const selectedPart = activePart && parts.includes(activePart) ? activePart : null
  const visibleChapters = selectedPart
    ? subject.chapters.filter((ch) => ch.part === selectedPart)
    : subject.chapters

  return (
    <main className="min-h-screen bg-white dark:bg-gray-950">
      {/* Breadcrumbs */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
        <Breadcrumbs
          items={[
            { label: classData.name, href: `/class/${classData.slug}` },
            selectedPart
              ? { label: subject.name, href: `/class/${classData.slug}/${subject.slug}` }
              : { label: subject.name },
            ...(selectedPart ? [{ label: selectedPart }] : []),
          ]}
        />
      </div>

      {/* Simple Header — matches Class > Subject page */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex items-center gap-3 mb-2">
          <div className={`h-10 w-10 rounded-xl bg-gradient-to-r ${gradient} text-white flex items-center justify-center`}>
            {renderSubjectIcon(subject.slug, 'h-5 w-5 text-white')}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
            {subject.name}{selectedPart ? ` (${selectedPart})` : ''} — Chapters
          </h1>
        </div>
        <p className="text-gray-500 dark:text-gray-400 text-base ml-[52px]">
          Select a chapter to explore study materials and practice questions
        </p>

        {parts.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-4 ml-[52px]">
            <Link
              href={`/class/${classData.slug}/${subject.slug}`}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                !selectedPart
                  ? `bg-gradient-to-r ${gradient} text-white shadow-sm`
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              All ({subject.chapters.length})
            </Link>
            {parts.map((p) => {
              const count = subject.chapters.filter((ch) => ch.part === p).length
              const isSelected = selectedPart === p
              return (
                <Link
                  key={p}
                  href={`/class/${classData.slug}/${subject.slug}?part=${encodeURIComponent(p)}`}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    isSelected
                      ? `bg-gradient-to-r ${gradient} text-white shadow-sm`
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {p} ({count})
                </Link>
              )
            })}
          </div>
        )}
      </div>

      {/* Chapter Cards Grid — matches Class > Subject card layout */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16">
        {visibleChapters.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {visibleChapters.map((chapter) => {
              const explanationCount = chapter._count?.explanations || 0
              const creativeCount = chapter._count?.creativeQuestions || 0
              const mcqCount = chapter._count?.mcqQuestions || 0
              const totalContent = explanationCount + creativeCount + mcqCount

              return (
                <Link
                  key={chapter.id}
                  href={`/class/${classData.slug}/${subject.slug}/${chapter.slug}`}
                >
                  <div className="group relative overflow-hidden rounded-xl shadow-md hover:shadow-xl transition-all duration-300 hover:scale-[1.02] bg-white dark:bg-gray-900 h-full">
                    {/* Gradient Header */}
                    <div className={`bg-gradient-to-r ${gradient} px-5 py-4 flex items-center justify-between`}>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-white/20 flex items-center justify-center">
                          <BookOpen className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <h3 className="font-bold text-white text-lg leading-tight">
                            {chapter.name}
                          </h3>
                          <p className="text-white/80 text-sm mt-0.5">
                            {totalContent > 0 ? `${totalContent} Questions` : 'Study Materials'}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-5 w-5 text-white/60 group-hover:text-white group-hover:translate-x-1 transition-all" />
                    </div>

                    {/* White Content Area */}
                    <div className="px-5 py-4">
                      <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed mb-3">
                        Explore {chapter.name} — explanations, MCQ, and creative questions
                      </p>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                          <BookOpen className="h-3.5 w-3.5" />
                          {explanationCount > 0 ? `${explanationCount} Main Book` : 'Main Book'}
                        </span>
                        <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-0 text-xs px-2 py-0.5 hover:bg-orange-100">
                          Free
                        </Badge>
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-16">
            <BookOpen className="h-12 w-12 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
            <h3 className="text-lg font-medium text-gray-500">No chapters available</h3>
            <p className="text-sm text-gray-400 mt-1">Chapters will be added soon.</p>
          </div>
        )}
      </div>
    </main>
  )
}
