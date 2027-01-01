'use client'

import { useState, useMemo } from 'react'
import { ChevronDown, ChevronUp, Lightbulb, Youtube } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { MathRenderer } from '@/components/exam/MathRenderer'
import { FormattedSolution } from './FormattedSolution'
import VideoPlayer from './VideoPlayer'
import { parseSolutions } from '@/lib/solution-utils'
import { parseSubjectParts } from '@/lib/subject-utils'

// ─── Types ──────────────────────────────────────────────
interface Explanation {
  id: string
  question: string
  solution?: string | null
  videoUrl?: string | null
  difficulty: string
  order: number
  type?: 'single' | 'group' | 'mcq' | null
  section?: string | null
  subQuestions?: string | null
}

interface McqPayload {
  kind: 'mcq'
  stem?: string | null
  options: Array<{ label: string; text: string }>
  correctAnswer: string
}

interface ExplanationTabProps {
  explanations: Explanation[]
  sections?: string | null
  isAdmin?: boolean
  onEdit?: (exp: Explanation) => void
}

// ─── YouTube embed helper ────────────────────────────────
function getYoutubeEmbedUrl(url: string): string | null {
  if (!url) return null
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ]
  for (const p of patterns) {
    const m = url.match(p)
    if (m?.[1]) return `https://www.youtube.com/embed/${m[1]}`
  }
  return null
}

// ─── Component ──────────────────────────────────────────
export default function ExplanationTab({ explanations, sections, isAdmin, onEdit }: ExplanationTabProps) {
  // openId: which parent question is open (shows solution or sub-questions list)
  const [openId, setOpenId] = useState<string | null>(null)
  // openSubId: which sub-question solution is open (independent from parent)
  const [openSubId, setOpenSubId] = useState<string | null>(null)
  // openVideoId: which parent video is showing inline
  const [openVideoId, setOpenVideoId] = useState<string | null>(null)
  // selectedMcqOption: student's selected option for Main Book MCQ items
  const [selectedMcqOption, setSelectedMcqOption] = useState<Record<string, string>>({})
  // activeSection: Main Book sub-tab filter (e.g. "3.1", "3.2")
  const [activeSection, setActiveSection] = useState<string>('all')

  const sectionList = useMemo(() => {
    const configured = parseSubjectParts(sections)
    const fromExps = explanations.map((e) => (e.section || '').trim()).filter(Boolean)
    const merged: string[] = []
    for (const s of [...configured, ...fromExps]) {
      if (!merged.includes(s)) merged.push(s)
    }
    return merged
  }, [sections, explanations])

  const visibleExplanations = useMemo(() => {
    if (activeSection === 'all') return explanations
    return explanations.filter((e) => (e.section || '').trim() === activeSection)
  }, [explanations, activeSection])

  const toggleParent = (id: string) => {
    setOpenId((prev) => {
      if (prev === id) {
        // Closing — also close any open sub/video for this parent
        setOpenSubId(null)
        setOpenVideoId(null)
        return null
      }
      // Opening a new parent — close sub and video
      setOpenSubId(null)
      setOpenVideoId(null)
      return id
    })
  }

  const toggleSub = (subId: string) => {
    setOpenSubId((prev) => (prev === subId ? null : subId))
  }

  const toggleVideo = (id: string) => {
    setOpenVideoId((prev) => (prev === id ? null : id))
  }

  if (explanations.length === 0) {
    return (
      <div className="text-center py-8">
        <Lightbulb className="h-10 w-10 mx-auto text-muted-foreground/30 mb-2" />
        <p className="text-sm font-medium text-muted-foreground">No explanations available</p>
        <p className="text-xs text-muted-foreground/60 mt-1">Explanations for this chapter will be added soon.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {sectionList.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {sectionList.map((sec) => {
            const count = explanations.filter((e) => (e.section || '').trim() === sec).length
            const isActive = activeSection === sec
            return (
              <button
                key={sec}
                type="button"
                onClick={() => setActiveSection((prev) => (prev === sec ? 'all' : sec))}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm sm:text-base font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-800 hover:border-emerald-400 hover:text-emerald-600 dark:hover:text-emerald-400'
                }`}
              >
                <span>{sec}</span>
                <span
                  className={`h-5 min-w-[20px] inline-flex items-center justify-center rounded-full text-xs font-bold px-1.5 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {visibleExplanations.length === 0 ? (
        <div className="text-center py-8 border border-dashed rounded-xl text-sm text-muted-foreground">
          এই অনুশীলনীতে এখনো কোনো প্রশ্ন যোগ করা হয়নি।
        </div>
      ) : (
        <div className="space-y-2">
          {visibleExplanations.map((explanation, index) => {
        const isExpanded = openId === explanation.id
        const isVideoVisible = openVideoId === explanation.id

        let subQs: { id?: string; label: string; question?: string; text?: string; solution?: string; videoUrl?: string }[] = []
        let mcqPayload: McqPayload | null = null
        if (explanation.subQuestions) {
          try {
            const parsed = JSON.parse(explanation.subQuestions)
            if (Array.isArray(parsed) && parsed.length > 0) {
              subQs = parsed.filter((sq: any) => sq.question?.trim() || sq.text?.trim())
            } else if (parsed && typeof parsed === 'object' && parsed.kind === 'mcq') {
              mcqPayload = parsed as McqPayload
            }
          } catch { /* fallback */ }
        }

        const hasSubQuestions = subQs.length > 0
        const isMcqItem = !!mcqPayload
        // Row is clickable if it has a solution, sub-questions, MCQ options, or a video
        const isClickable = hasSubQuestions || isMcqItem || !!explanation.solution || !!explanation.videoUrl

        return (
          <Card
            key={explanation.id}
            className="border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-emerald-300 dark:hover:border-emerald-700/70 transition-colors rounded-xl shadow-xs overflow-hidden py-0 gap-0"
          >
            <CardContent className="p-0">

              {/* ══ Question Row — entire row is clickable to toggle ══ */}
              <div
                className={`px-3.5 py-2.5 select-none transition-colors ${
                  isClickable
                    ? 'cursor-pointer hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20'
                    : 'cursor-default'
                }`}
                onClick={() => isClickable && toggleParent(explanation.id)}
              >
                <div className="flex items-center justify-between gap-3">
                  {/* Number badge + question text */}
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      {index + 1}
                    </span>
                    <MathRenderer
                      content={explanation.question}
                      className="text-sm text-gray-900 dark:text-gray-100 leading-snug flex-1"
                    />
                  </div>

                  {/* Edit button + chevron */}
                  <div className="flex items-center gap-1.5 shrink-0 self-start pt-0.5">
                    {isAdmin && onEdit && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => { e.stopPropagation(); onEdit(explanation) }}
                        className="h-5 text-[9px] gap-1 border-muted-foreground/20 text-muted-foreground hover:text-foreground px-1.5"
                      >
                        <span>✏️ Edit</span>
                      </Button>
                    )}
                    {isClickable && (
                      isExpanded
                        ? <ChevronUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        : <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                </div>
              </div>

              {/* ══ MCQ inside Main Book: interactive ক–ঘ options ══ */}
              {isMcqItem && mcqPayload && (
                <div className="px-3.5 pb-3 pt-1 space-y-2 border-t border-gray-100 dark:border-gray-800/70">
                  {mcqPayload.stem && (
                    <div className="text-xs text-muted-foreground bg-muted/30 rounded-lg px-2.5 py-1.5">
                      <MathRenderer content={mcqPayload.stem} />
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {mcqPayload.options.map((opt) => {
                      const picked = selectedMcqOption[explanation.id]
                      const isPicked = picked === opt.label
                      const isCorrect = mcqPayload!.correctAnswer === opt.label
                      let btnClass =
                        'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-950/60 hover:border-emerald-400'
                      if (picked) {
                        if (isCorrect) {
                          btnClass =
                            'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                        } else if (isPicked) {
                          btnClass =
                            'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                        }
                      }
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setSelectedMcqOption((prev) => ({ ...prev, [explanation.id]: opt.label }))
                            if (openId !== explanation.id && explanation.solution) {
                              setOpenId(explanation.id)
                            }
                          }}
                          className={`flex items-center gap-2 text-left px-2.5 py-1.5 rounded-lg border text-xs transition-colors ${btnClass}`}
                        >
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                            {opt.label})
                          </span>
                          <MathRenderer content={opt.text} className="text-xs flex-1" />
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* ══ SINGLE or MCQ question: solution panel ══════════════════ */}
              {!hasSubQuestions && isExpanded && (
                <div className="border-t border-emerald-100 dark:border-emerald-900/30 bg-emerald-50/50 dark:bg-emerald-950/10 px-3 sm:px-4 py-3">
                  <div className="flex items-start gap-2">
                    <Lightbulb className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0 space-y-2">
                      {/* Header row */}
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wide">
                          Solution
                        </p>
                        {explanation.videoUrl && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); toggleVideo(explanation.id) }}
                            className="h-6 text-[10px] gap-1 px-2 text-rose-700 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/20"
                          >
                            <Youtube className="h-3 w-3" />
                            {isVideoVisible ? 'Hide Video' : 'Video Lecture'}
                          </Button>
                        )}
                      </div>

                      {/* Solution text + Alternative Solutions */}
                      {explanation.solution && (() => {
                        const { main, alternatives } = parseSolutions(explanation.solution)
                        return (
                          <div className="space-y-2.5">
                            {main && (
                              <FormattedSolution
                                content={main}
                                className="text-sm leading-relaxed text-foreground/90"
                              />
                            )}
                            {alternatives.map((alt, altIdx) => (
                              <div
                                key={altIdx}
                                className="rounded-lg border border-emerald-200/70 dark:border-emerald-800/50 bg-white/70 dark:bg-gray-900/60 p-2.5 space-y-1"
                              >
                                <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                                  বিকল্প সমাধান {altIdx + 1} (Alternative Solution {altIdx + 1})
                                </p>
                                <FormattedSolution
                                  content={alt}
                                  className="text-sm leading-relaxed text-foreground/90"
                                />
                              </div>
                            ))}
                          </div>
                        )
                      })()}

                      {/* Inline video (no solution) — use VideoPlayer */}
                      {!explanation.solution && explanation.videoUrl && (
                        <VideoPlayer url={explanation.videoUrl} title={`Explanation ${index + 1}`} compact />
                      )}

                      {/* Embedded YouTube player (solution + video) */}
                      {explanation.solution && explanation.videoUrl && isVideoVisible && (
                        <div className="border-t border-rose-100 dark:border-rose-900/30 pt-2">
                          <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-black/5 shadow-inner">
                            <iframe
                              src={getYoutubeEmbedUrl(explanation.videoUrl) || explanation.videoUrl}
                              title="Video Lecture"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              className="absolute inset-0 w-full h-full"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ══ GROUP: sub-questions list (shown when parent is open) ══ */}
              {hasSubQuestions && isExpanded && (
                <div className="border-t border-dashed border-gray-100 dark:border-gray-800 px-3 pt-3 pb-2 space-y-1.5">
                  <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5 uppercase tracking-wide flex items-center gap-1 ml-7">
                    <Lightbulb className="h-2.5 w-2.5" />
                    Sub Questions — click to show solution
                  </p>

                  {subQs.map((sq, sqIdx) => {
                    const subId = `${explanation.id}-${sq.id || sqIdx}`
                    const isSubExpanded = openSubId === subId
                    const subClickable = !!(sq.solution || sq.videoUrl)

                    return (
                      <div key={sq.id || sqIdx} className="ml-7 space-y-1.5">
                        {/* Sub-question row — clickable */}
                        <div
                          className={`flex items-start gap-2 bg-muted/10 p-2 rounded-lg border transition-colors ${
                            subClickable
                              ? 'cursor-pointer hover:bg-emerald-50/50 dark:hover:bg-emerald-950/10'
                              : 'cursor-default'
                          }`}
                          onClick={(e) => {
                            e.stopPropagation()
                            if (subClickable) toggleSub(subId)
                          }}
                        >
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-emerald-100/50 dark:bg-emerald-950/30 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                            {sq.label}
                          </span>
                          <MathRenderer
                            content={sq.question || sq.text || ''}
                            className="text-sm leading-relaxed flex-1"
                          />
                          {subClickable && (
                            isSubExpanded
                              ? <ChevronUp className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400 shrink-0 self-start mt-0.5" />
                              : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0 self-start mt-0.5" />
                          )}
                        </div>

                        {/* Sub solution (expandable) */}
                        {subClickable && isSubExpanded && (
                          <div className="ml-7 bg-emerald-50/30 dark:bg-emerald-950/5 border border-dashed rounded-lg p-2.5 space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
                            {sq.solution && (() => {
                              const { main, alternatives } = parseSolutions(sq.solution)
                              return (
                                <div className="space-y-2.5">
                                  {main && (
                                    <FormattedSolution
                                      content={main}
                                      className="text-sm leading-relaxed text-foreground/85"
                                    />
                                  )}
                                  {alternatives.map((alt, altIdx) => (
                                    <div
                                      key={altIdx}
                                      className="rounded-lg border border-emerald-200/70 dark:border-emerald-800/50 bg-white/70 dark:bg-gray-900/60 p-2.5 space-y-1"
                                    >
                                      <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                                        বিকল্প সমাধান {altIdx + 1} (Alternative Solution {altIdx + 1})
                                      </p>
                                      <FormattedSolution
                                        content={alt}
                                        className="text-sm leading-relaxed text-foreground/85"
                                      />
                                    </div>
                                  ))}
                                </div>
                              )
                            })()}
                            {sq.videoUrl && (
                              <div className="mt-2">
                                <VideoPlayer url={sq.videoUrl} title={`Part ${sq.label}`} compact />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}

            </CardContent>
          </Card>
        )
      })}
        </div>
      )}
    </div>
  )
}
