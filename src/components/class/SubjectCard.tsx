'use client'

import Link from 'next/link'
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
  Music,
  Palette,
  Dumbbell,
  Leaf,
  Layers,
  type LucideIcon,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { parseSubjectParts } from '@/lib/subject-utils'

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
  music: Music,
  art: Palette,
  pe: Dumbbell,
  science: Microscope,
  botany: Leaf,
  zoology: Leaf,
}

function getSubjectIcon(slug: string): LucideIcon {
  const key = slug.toLowerCase()
  for (const [pattern, icon] of Object.entries(subjectIconMap)) {
    if (key.includes(pattern)) return icon
  }
  return BookOpen
}

interface SubjectCardProps {
  classSlug: string
  subject: {
    id: string
    name: string
    slug: string
    parts?: string | null
    chapters: Array<{ id: string; name: string; part?: string | null }>
  }
  gradient: string
}

export function SubjectCard({ classSlug, subject, gradient }: SubjectCardProps) {
  const IconComponent = getSubjectIcon(subject.slug)
  const parts = parseSubjectParts(subject.parts)
  const hasParts = parts.length >= 2

  const totalChapters = subject.chapters?.length || 0

  if (!hasParts) {
    return (
      <Link href={`/class/${classSlug}/${subject.slug}`}>
        <div className="group relative overflow-hidden rounded-xl shadow-md hover:shadow-xl transition-all duration-300 hover:scale-[1.02] bg-white dark:bg-gray-900 h-full">
          <div className={`bg-gradient-to-r ${gradient} px-5 py-4 flex items-center justify-between`}>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-white/20 flex items-center justify-center">
                <IconComponent className="h-5 w-5 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-white text-lg leading-tight">
                  {subject.name}
                </h3>
                <p className="text-white/80 text-sm mt-0.5">
                  {totalChapters} Chapters
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-white/60 group-hover:text-white group-hover:translate-x-1 transition-all" />
          </div>

          <div className="px-5 py-4">
            <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed mb-3">
              Explore {subject.name} chapters, lessons, and study materials
            </p>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                <BookOpen className="h-3.5 w-3.5" />
                {totalChapters} Chapters
              </span>
              <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-0 text-xs px-2 py-0.5 hover:bg-orange-100">
                Free
              </Badge>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  return (
    <div className="group relative rounded-xl h-full min-h-[172px] select-none">
      {/* Default Card (smooth fade out, no layout/scale shift) */}
      <div className="overflow-hidden rounded-xl shadow-md bg-white dark:bg-gray-900 h-full transition-opacity duration-300 ease-out group-hover:opacity-0 group-hover:pointer-events-none">
        <div className={`bg-gradient-to-r ${gradient} px-5 py-4 flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-white/20 flex items-center justify-center">
              <IconComponent className="h-5 w-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-white text-lg leading-tight">
                {subject.name}
              </h3>
              <p className="text-white/80 text-sm mt-0.5">
                {totalChapters} Chapters • {parts.length} Parts
              </p>
            </div>
          </div>
          <Layers className="h-5 w-5 text-white/75" />
        </div>

        <div className="px-5 py-4">
          <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed mb-3">
            Explore {subject.name} ({parts.join(' & ')}) chapters and study materials
          </p>
          <div className="flex items-center gap-3 text-xs flex-wrap">
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
              <BookOpen className="h-3.5 w-3.5" />
              {totalChapters} Chapters
            </span>
            <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-0 text-xs px-2 py-0.5 hover:bg-orange-100">
              Free
            </Badge>
            <span className="text-[11px] text-gray-400 dark:text-gray-500 ml-auto">
              Hover to split
            </span>
          </div>
        </div>
      </div>

      {/* Split Cards View (smoothly splits apart from center: Top = 1st Part, Bottom = 2nd Part) */}
      <div className="absolute inset-0 flex flex-col gap-2 opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition-opacity duration-300 ease-out">
        {parts.slice(0, 2).map((partName, idx) => {
          const partChapters = subject.chapters.filter((ch) => ch.part === partName).length
          const isTop = idx === 0

          return (
            <Link
              key={partName}
              href={`/class/${classSlug}/${subject.slug}?part=${encodeURIComponent(partName)}`}
              className={`group/part flex-1 rounded-xl px-4 py-3 flex items-center justify-between shadow-lg transition-all duration-300 ease-out will-change-transform ${
                isTop
                  ? `translate-y-2 group-hover:translate-y-0 bg-gradient-to-r ${gradient} text-white hover:brightness-110`
                  : '-translate-y-2 group-hover:translate-y-0 bg-gray-900 dark:bg-gray-800 border border-gray-700/80 hover:border-white/40 hover:bg-gray-800/95 text-white'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 font-bold text-sm ${
                    isTop ? 'bg-white/20 text-white' : `bg-gradient-to-r ${gradient} text-white`
                  }`}
                >
                  {idx + 1}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider opacity-75 truncate">
                    {subject.name}
                  </p>
                  <h4 className="font-bold text-base leading-tight truncate">
                    {partName}
                  </h4>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs px-2 py-0.5 rounded-full bg-white/15 text-white/90">
                  {partChapters} Ch
                </span>
                <ArrowRight className="h-4 w-4 text-white/80 transition-transform duration-200 group-hover/part:translate-x-1" />
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
