'use client'

import { useState, useEffect, useMemo } from 'react'
import {
  Printer, Plus, Trash2, ArrowUp, ArrowDown, Search,
  BookOpen, Lightbulb, CheckSquare, FileText, Eye, Sparkles, Database, ChevronDown, ChevronUp
} from 'lucide-react'
import { Breadcrumbs } from '@/components/shared/Breadcrumbs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { MathRenderer } from '@/components/exam/MathRenderer'

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']
const toBn = (n: number | string) => String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)])

interface PaperSubQ {
  label: string
  text: string
  marks: string
}

interface PaperMcqOption {
  label: string
  text: string
}

interface PaperQuestion {
  uid: string
  kind: 'short' | 'creative' | 'mcq'
  stem: string
  marks?: string
  subQuestions?: PaperSubQ[]
  options?: PaperMcqOption[]
}

interface PaperSection {
  id: string
  title: string
  instruction: string
  marksSummary: string
  questions: PaperQuestion[]
}

interface QuestionPaperBuilderProps {
  classes: Array<{ id: string; name: string; slug: string }>
  subjects: Array<{ id: string; name: string; slug: string; classId: string }>
}

const uid = () => Math.random().toString(36).slice(2, 10)

export default function QuestionPaperBuilder({ classes, subjects }: QuestionPaperBuilderProps) {
  // ─── Header Meta ──────────────────────────────────────
  const [schoolName, setSchoolName] = useState('')
  const [examTitle, setExamTitle] = useState('বার্ষিক পরীক্ষা – ২০২৬')
  const [setLabel, setSetLabel] = useState('সেট: খ')
  const [classNameLabel, setClassNameLabel] = useState('নবম')
  const [subjectNameLabel, setSubjectNameLabel] = useState('গণিত (সৃজনশীল)')
  const [subjectCode, setSubjectCode] = useState('১০৯')
  const [duration, setDuration] = useState('২ ঘণ্টা ৩০ মিনিট')
  const [fullMarks, setFullMarks] = useState('৭০')
  const [generalNote, setGeneralNote] = useState(
    'বিঃ দ্রঃ ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক। ক-বিভাগ হতে ২টি, খ-বিভাগ হতে ২টি, গ-বিভাগ হতে ২টি এবং ঘ-বিভাগ হতে ১টি করে মোট ৭টি প্রশ্নের উত্তর দাও।'
  )
  const [columns, setColumns] = useState<1 | 2>(1)
  const [headerOpen, setHeaderOpen] = useState(true)

  // ─── Sections ─────────────────────────────────────────
  const [sections, setSections] = useState<PaperSection[]>([
    { id: uid(), title: 'ক-বিভাগ (বীজগণিত)', instruction: '', marksSummary: '', questions: [] },
    { id: uid(), title: 'খ-বিভাগ (জ্যামিতি)', instruction: '', marksSummary: '', questions: [] },
    { id: uid(), title: 'গ-বিভাগ (ত্রিকোণমিতি ও পরিমিতি)', instruction: '', marksSummary: '', questions: [] },
    { id: uid(), title: 'ঘ-বিভাগ (পরিসংখ্যান)', instruction: '', marksSummary: '', questions: [] },
  ])
  const [activeSectionId, setActiveSectionId] = useState<string>(() => sections[0]?.id || '')

  // ─── DB Question Picker State ─────────────────────────
  const [pickClassId, setPickClassId] = useState<string>(() => {
    const c9 = classes.find((c) => c.slug === 'class-9')
    return c9?.id || classes[0]?.id || ''
  })
  const [pickSubjectId, setPickSubjectId] = useState<string>('')
  const [pickChapters, setPickChapters] = useState<Array<{ id: string; name: string }>>([])
  const [pickChapterId, setPickChapterId] = useState<string>('')
  const [pickSource, setPickSource] = useState<'explanations' | 'creative' | 'mcq'>('explanations')
  const [pickSearch, setPickSearch] = useState('')
  const [dbLoading, setDbLoading] = useState(false)
  const [dbItems, setDbItems] = useState<{
    explanations: any[]
    creativeQuestions: any[]
    mcqQuestions: any[]
  }>({ explanations: [], creativeQuestions: [], mcqQuestions: [] })

  const filteredSubjects = useMemo(
    () => subjects.filter((s) => s.classId === pickClassId),
    [subjects, pickClassId]
  )

  useEffect(() => {
    if (filteredSubjects.length > 0 && !filteredSubjects.some((s) => s.id === pickSubjectId)) {
      const math = filteredSubjects.find((s) => s.name.toLowerCase().includes('math'))
      setPickSubjectId((math || filteredSubjects[0]).id)
    } else if (filteredSubjects.length === 0) {
      setPickSubjectId('')
    }
  }, [filteredSubjects, pickSubjectId])

  useEffect(() => {
    if (!pickSubjectId) {
      setPickChapters([])
      setPickChapterId('')
      return
    }
    fetch(`/api/chapters?subjectId=${pickSubjectId}`)
      .then((r) => r.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : []
        setPickChapters(list)
        if (list.length > 0) setPickChapterId(list[0].id)
        else setPickChapterId('')
      })
      .catch(() => setPickChapters([]))
  }, [pickSubjectId])

  useEffect(() => {
    if (!pickChapterId) {
      setDbItems({ explanations: [], creativeQuestions: [], mcqQuestions: [] })
      return
    }
    setDbLoading(true)
    fetch(`/api/chapters/${pickChapterId}?include=content`)
      .then((r) => r.json())
      .then((data) => {
        setDbItems({
          explanations: Array.isArray(data?.explanations) ? data.explanations : [],
          creativeQuestions: Array.isArray(data?.creativeQuestions) ? data.creativeQuestions : [],
          mcqQuestions: Array.isArray(data?.mcqQuestions) ? data.mcqQuestions : [],
        })
      })
      .catch(() => setDbItems({ explanations: [], creativeQuestions: [], mcqQuestions: [] }))
      .finally(() => setDbLoading(false))
  }, [pickChapterId])

  useEffect(() => {
    if (sections.length > 0 && !sections.some((s) => s.id === activeSectionId)) {
      setActiveSectionId(sections[0].id)
    }
  }, [sections, activeSectionId])

  // ─── Template Presets ─────────────────────────────────
  const applyPreset = (preset: 'cq70' | 'short_cq70' | 'mcq30') => {
    if (preset === 'cq70') {
      setSubjectNameLabel('গণিত (সৃজনশীল)')
      setDuration('২ ঘণ্টা ৩০ মিনিট')
      setFullMarks('৭০')
      setGeneralNote(
        'বিঃ দ্রঃ ডান পাশের সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক। ক-বিভাগ হতে ২টি, খ-বিভাগ হতে ২টি, গ-বিভাগ হতে ২টি এবং ঘ-বিভাগ হতে ১টি করে মোট ৭টি প্রশ্নের উত্তর দাও।'
      )
      const next: PaperSection[] = [
        { id: uid(), title: 'ক-বিভাগ (বীজগণিত)', instruction: '', marksSummary: '', questions: [] },
        { id: uid(), title: 'খ-বিভাগ (জ্যামিতি)', instruction: '', marksSummary: '', questions: [] },
        { id: uid(), title: 'গ-বিভাগ (ত্রিকোণমিতি ও পরিমিতি)', instruction: '', marksSummary: '', questions: [] },
        { id: uid(), title: 'ঘ-বিভাগ (পরিসংখ্যান)', instruction: '', marksSummary: '', questions: [] },
      ]
      setSections(next)
      setActiveSectionId(next[0].id)
    } else if (preset === 'short_cq70') {
      setSubjectNameLabel('গণিত')
      setDuration('২ ঘণ্টা ৩০ মিনিট')
      setFullMarks('৭০')
      setGeneralNote('(বি. দ্র. দক্ষিণ পার্শ্বস্থ সংখ্যা প্রশ্নের পূর্ণমান জ্ঞাপক।)')
      const next: PaperSection[] = [
        {
          id: uid(),
          title: 'ক-বিভাগ : সংক্ষিপ্ত উত্তর প্রশ্ন-২০',
          instruction: 'নিচের প্রশ্নগুলো হতে যে কোন দশটি প্রশ্নের উত্তর দাও:',
          marksSummary: '১০×২=২০',
          questions: [],
        },
        {
          id: uid(),
          title: 'খ-বিভাগ : বীজগণিত (সৃজনশীল প্রশ্ন-৫০)',
          instruction: 'প্রত্যেক বিভাগ থেকে কমপক্ষে ১টি করে মোট ৫টি প্রশ্নের উত্তর দিতে হবে:',
          marksSummary: '৫×১০=৫০',
          questions: [],
        },
        { id: uid(), title: 'গ-বিভাগ : জ্যামিতি', instruction: '', marksSummary: '', questions: [] },
      ]
      setSections(next)
      setActiveSectionId(next[0].id)
    } else {
      setSubjectNameLabel('গণিত (বহুনির্বাচনি)')
      setDuration('৩০ মিনিট')
      setFullMarks('৩০')
      setGeneralNote('বিঃ দ্রঃ প্রতিটি প্রশ্নের মান ১। সঠিক উত্তরটিতে টিক (✓) চিহ্ন দাও।')
      const next: PaperSection[] = [
        { id: uid(), title: 'বহুনির্বাচনি প্রশ্ন', instruction: 'সকল প্রশ্নের উত্তর দাও:', marksSummary: '৩০×১=৩০', questions: [] },
      ]
      setSections(next)
      setActiveSectionId(next[0].id)
    }
  }

  // ─── Section & Question Mutators ──────────────────────
  const addQuestionToActiveSection = (q: PaperQuestion) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.id === activeSectionId
          ? { ...sec, questions: [...sec.questions, q] }
          : sec
      )
    )
  }

  const addFromDbExplanation = (exp: any) => {
    if (exp.type === 'group' && exp.subQuestions) {
      try {
        const subs = JSON.parse(exp.subQuestions)
        if (Array.isArray(subs) && subs.length > 0) {
          addQuestionToActiveSection({
            uid: uid(),
            kind: 'creative',
            stem: exp.question,
            subQuestions: subs.map((sq: any, i: number) => ({
              label: sq.label || ['ক', 'খ', 'গ', 'ঘ'][i] || String(i + 1),
              text: sq.question || sq.text || '',
              marks: i === 0 ? '২' : '৪',
            })),
          })
          return
        }
      } catch { /* fallback */ }
    }
    addQuestionToActiveSection({
      uid: uid(),
      kind: 'short',
      stem: exp.question,
      marks: '২',
    })
  }

  const addFromDbCreative = (cq: any) => {
    let subs: PaperSubQ[] = []
    if (cq.subQuestions) {
      try {
        const parsed = JSON.parse(cq.subQuestions)
        if (Array.isArray(parsed)) {
          subs = parsed.map((sq: any, i: number) => ({
            label: sq.label || ['ক', 'খ', 'গ'][i] || String(i + 1),
            text: sq.text || sq.question || '',
            marks: i === 0 ? '২' : '৪',
          }))
        }
      } catch { /* ignore */ }
    }
    if (subs.length === 0) {
      if (cq.subQuestionA) subs.push({ label: 'ক', text: cq.subQuestionA, marks: '২' })
      if (cq.subQuestionB) subs.push({ label: 'খ', text: cq.subQuestionB, marks: '৪' })
      if (cq.subQuestionC) subs.push({ label: 'গ', text: cq.subQuestionC, marks: '৪' })
    }
    addQuestionToActiveSection({
      uid: uid(),
      kind: 'creative',
      stem: cq.question,
      subQuestions: subs,
    })
  }

  const addFromDbMcq = (mcq: any) => {
    let opts: PaperMcqOption[] = []
    if (mcq.options) {
      try {
        const parsed = JSON.parse(mcq.options)
        if (Array.isArray(parsed)) {
          opts = parsed.map((o: any, i: number) => ({
            label: o.label || ['ক', 'খ', 'গ', 'ঘ'][i] || String(i + 1),
            text: o.text || '',
          }))
        }
      } catch { /* ignore */ }
    }
    if (opts.length === 0) {
      if (mcq.optionA) opts.push({ label: 'ক', text: mcq.optionA })
      if (mcq.optionB) opts.push({ label: 'খ', text: mcq.optionB })
      if (mcq.optionC) opts.push({ label: 'গ', text: mcq.optionC })
      if (mcq.optionD) opts.push({ label: 'ঘ', text: mcq.optionD })
    }
    addQuestionToActiveSection({
      uid: uid(),
      kind: 'mcq',
      stem: mcq.question,
      marks: '১',
      options: opts,
    })
  }

  const moveQuestion = (secId: string, idx: number, dir: -1 | 1) => {
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== secId) return sec
        const target = idx + dir
        if (target < 0 || target >= sec.questions.length) return sec
        const next = [...sec.questions]
        ;[next[idx], next[target]] = [next[target], next[idx]]
        return { ...sec, questions: next }
      })
    )
  }

  const removeQuestion = (secId: string, qUid: string) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.id === secId
          ? { ...sec, questions: sec.questions.filter((q) => q.uid !== qUid) }
          : sec
      )
    )
  }

  const updateQuestion = (secId: string, qUid: string, patch: Partial<PaperQuestion>) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.id === secId
          ? {
              ...sec,
              questions: sec.questions.map((q) => (q.uid === qUid ? { ...q, ...patch } : q)),
            }
          : sec
      )
    )
  }

  const totalSelectedQuestions = sections.reduce((acc, s) => acc + s.questions.length, 0)

  const filteredDbList = useMemo(() => {
    const q = pickSearch.toLowerCase().trim()
    const raw =
      pickSource === 'explanations'
        ? dbItems.explanations
        : pickSource === 'creative'
        ? dbItems.creativeQuestions
        : dbItems.mcqQuestions
    if (!q) return raw
    return raw.filter((item) => (item.question || '').toLowerCase().includes(q))
  }, [dbItems, pickSource, pickSearch])

  // Running question numbering across the paper
  let runningNum = 0

  return (
    <div className="space-y-3">
      {/* Compact Top Bar (hidden on print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-card px-4 py-2.5 rounded-xl border shadow-xs">
        <div className="min-w-0">
          <Breadcrumbs items={[{ label: 'Teacher Corner' }, { label: 'Make Question' }]} />
        </div>

        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <FileText className="h-4 w-4" />
          </div>
          <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-gray-900 dark:text-white">
            Make Question Paper
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Select value={String(columns)} onValueChange={(v) => setColumns(Number(v) as 1 | 2)}>
            <SelectTrigger className="h-8 w-36 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">1 Column Print</SelectItem>
              <SelectItem value="2">2 Column Print</SelectItem>
            </SelectContent>
          </Select>
          <Button
            size="sm"
            onClick={() => window.print()}
            className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
          >
            <Printer className="h-4 w-4" /> Print / Save PDF
          </Button>
        </div>
      </div>

      {/* SPLIT LAYOUT: Left = Information & Builder | Right = Instant Question Paper Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT SIDE: Information, Presets, DB Picker, Sections */}
        <div className="no-print lg:col-span-6 space-y-3">
          {/* Presets Strip */}
          <div className="flex flex-wrap items-center gap-1.5 bg-card px-3 py-2 rounded-xl border shadow-xs">
            <span className="text-xs font-medium text-muted-foreground mr-1">Presets:</span>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => applyPreset('cq70')}>
              <Sparkles className="h-3 w-3 mr-1 text-emerald-600" /> সৃজনশীল (৭০)
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => applyPreset('short_cq70')}>
              সংক্ষিপ্ত + সৃজনশীল (৭০)
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => applyPreset('mcq30')}>
              MCQ (৩০)
            </Button>
          </div>

          {/* Header Info */}
          <Card className="border shadow-xs">
            <CardHeader
              className="py-2.5 px-4 cursor-pointer select-none flex flex-row items-center justify-between"
              onClick={() => setHeaderOpen((v) => !v)}
            >
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4 text-emerald-600" />
                পরীক্ষার শিরোনাম ও তথ্য (Exam Paper Header)
              </CardTitle>
              <span className="text-muted-foreground">
                {headerOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </span>
            </CardHeader>
            {headerOpen && (
              <CardContent className="px-4 pb-4 pt-0 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-xs">প্রতিষ্ঠানের নাম (Optional)</Label>
                    <Input
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      placeholder="যেমন: সোহাগপুর আছিয়া সফি উদ্দিন আদর্শ মাধ্যমিক বিদ্যালয়"
                      className="h-8 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">পরীক্ষার নাম</Label>
                    <Input value={examTitle} onChange={(e) => setExamTitle(e.target.value)} className="h-8 text-sm" />
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">শ্রেণি</Label>
                    <Input value={classNameLabel} onChange={(e) => setClassNameLabel(e.target.value)} className="h-8 text-sm" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">বিষয়</Label>
                    <Input value={subjectNameLabel} onChange={(e) => setSubjectNameLabel(e.target.value)} className="h-8 text-sm" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">বিষয় কোড</Label>
                    <Input value={subjectCode} onChange={(e) => setSubjectCode(e.target.value)} className="h-8 text-sm" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">সেট</Label>
                    <Input value={setLabel} onChange={(e) => setSetLabel(e.target.value)} className="h-8 text-sm" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label className="text-xs">সময়</Label>
                    <Input value={duration} onChange={(e) => setDuration(e.target.value)} className="h-8 text-sm" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">পূর্ণমান</Label>
                    <Input value={fullMarks} onChange={(e) => setFullMarks(e.target.value)} className="h-8 text-sm" />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">বিঃ দ্রঃ / সাধারণ নির্দেশনা</Label>
                  <Textarea
                    value={generalNote}
                    onChange={(e) => setGeneralNote(e.target.value)}
                    rows={2}
                    className="text-xs"
                  />
                </div>
              </CardContent>
            )}
          </Card>

          {/* Sections & Selected Questions */}
          <Card className="border shadow-xs">
            <CardHeader className="py-2.5 px-4 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">বিভাগসমূহ (Sections)</CardTitle>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() => {
                  const ns: PaperSection = {
                    id: uid(),
                    title: `নতুন বিভাগ ${sections.length + 1}`,
                    instruction: '',
                    marksSummary: '',
                    questions: [],
                  }
                  setSections((prev) => [...prev, ns])
                  setActiveSectionId(ns.id)
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Add Section
              </Button>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {sections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSectionId(sec.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                      activeSectionId === sec.id
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-muted/40 hover:bg-muted text-foreground border-border'
                    }`}
                  >
                    {sec.title} ({sec.questions.length})
                  </button>
                ))}
              </div>

              {sections
                .filter((s) => s.id === activeSectionId)
                .map((sec) => (
                  <div key={sec.id} className="rounded-lg border p-3 space-y-2.5 bg-muted/10">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="space-y-1 sm:col-span-2">
                        <Label className="text-xs">বিভাগের নাম</Label>
                        <Input
                          value={sec.title}
                          onChange={(e) =>
                            setSections((prev) =>
                              prev.map((x) => (x.id === sec.id ? { ...x, title: e.target.value } : x))
                            )
                          }
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">নম্বর বণ্টন (যেমন: ৫×১০=৫০)</Label>
                        <Input
                          value={sec.marksSummary}
                          onChange={(e) =>
                            setSections((prev) =>
                              prev.map((x) => (x.id === sec.id ? { ...x, marksSummary: e.target.value } : x))
                            )
                          }
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        value={sec.instruction}
                        placeholder="বিভাগের নির্দেশনা (Optional, যেমন: নিচের যেকোনো ১০টি প্রশ্নের উত্তর দাও)"
                        onChange={(e) =>
                          setSections((prev) =>
                            prev.map((x) => (x.id === sec.id ? { ...x, instruction: e.target.value } : x))
                          )
                        }
                        className="h-8 text-xs flex-1"
                      />
                      {sections.length > 1 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 text-destructive text-xs"
                          onClick={() => setSections((prev) => prev.filter((x) => x.id !== sec.id))}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>

                    {/* Custom Question Buttons */}
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() =>
                          addQuestionToActiveSection({
                            uid: uid(),
                            kind: 'creative',
                            stem: 'নতুন উদ্দীপক লিখুন...',
                            subQuestions: [
                              { label: 'ক', text: 'প্রশ্ন ক', marks: '২' },
                              { label: 'খ', text: 'প্রশ্ন খ', marks: '৪' },
                              { label: 'গ', text: 'প্রশ্ন গ', marks: '৪' },
                            ],
                          })
                        }
                      >
                        <Plus className="h-3 w-3 mr-1" /> Custom সৃজনশীল
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() =>
                          addQuestionToActiveSection({
                            uid: uid(),
                            kind: 'short',
                            stem: 'নতুন সংক্ষিপ্ত প্রশ্ন লিখুন...',
                            marks: '২',
                          })
                        }
                      >
                        <Plus className="h-3 w-3 mr-1" /> Custom সংক্ষিপ্ত
                      </Button>
                    </div>

                    {/* Selected Questions in this section */}
                    <div className="space-y-2">
                      {sec.questions.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-4 border border-dashed rounded-lg">
                          নিচের ডাটাবেজ তালিকা থেকে প্রশ্ন যোগ করুন অথবা Custom বাটনে ক্লিক করুন।
                        </p>
                      ) : (
                        sec.questions.map((q, qIdx) => (
                          <div key={q.uid} className="rounded-lg border bg-background p-2.5 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <Badge variant="secondary" className="text-[10px]">
                                #{toBn(qIdx + 1)} ({q.kind === 'creative' ? 'সৃজনশীল' : q.kind === 'mcq' ? 'MCQ' : 'সংক্ষিপ্ত'})
                              </Badge>
                              <div className="flex items-center gap-1">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6"
                                  onClick={() => moveQuestion(sec.id, qIdx, -1)}
                                  disabled={qIdx === 0}
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6"
                                  onClick={() => moveQuestion(sec.id, qIdx, 1)}
                                  disabled={qIdx === sec.questions.length - 1}
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6 text-destructive"
                                  onClick={() => removeQuestion(sec.id, q.uid)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                            <Textarea
                              value={q.stem}
                              onChange={(e) => updateQuestion(sec.id, q.uid, { stem: e.target.value })}
                              rows={2}
                              className="text-xs"
                            />
                            {q.kind !== 'creative' && (
                              <div className="flex items-center gap-2">
                                <Label className="text-[11px] text-muted-foreground">নম্বর:</Label>
                                <Input
                                  value={q.marks || '২'}
                                  onChange={(e) => updateQuestion(sec.id, q.uid, { marks: e.target.value })}
                                  className="h-7 w-16 text-xs"
                                />
                              </div>
                            )}
                            {q.kind === 'creative' && q.subQuestions && (
                              <div className="space-y-1.5 pl-2 border-l-2">
                                {q.subQuestions.map((sq, sIdx) => (
                                  <div key={sIdx} className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold w-4">{sq.label}.</span>
                                    <Input
                                      value={sq.text}
                                      onChange={(e) => {
                                        const next = [...(q.subQuestions || [])]
                                        next[sIdx] = { ...next[sIdx], text: e.target.value }
                                        updateQuestion(sec.id, q.uid, { subQuestions: next })
                                      }}
                                      className="h-7 text-xs flex-1"
                                    />
                                    <Input
                                      value={sq.marks}
                                      onChange={(e) => {
                                        const next = [...(q.subQuestions || [])]
                                        next[sIdx] = { ...next[sIdx], marks: e.target.value }
                                        updateQuestion(sec.id, q.uid, { subQuestions: next })
                                      }}
                                      className="h-7 w-12 text-xs text-center"
                                      title="Marks"
                                    />
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}
            </CardContent>
          </Card>

          {/* Database Question Picker */}
          <Card className="border shadow-xs">
            <CardHeader className="py-2.5 px-4 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Database className="h-4 w-4 text-emerald-600" />
                ডাটাবেজ থেকে প্রশ্ন যুক্ত করুন
              </CardTitle>
              <Badge variant="outline" className="text-[10px]">
                {sections.find((s) => s.id === activeSectionId)?.title || 'Section'}
              </Badge>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-2.5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <Select value={pickClassId} onValueChange={setPickClassId}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Class" />
                  </SelectTrigger>
                  <SelectContent>
                    {classes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={pickSubjectId} onValueChange={setPickSubjectId}>
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredSubjects.map((s) => (
                      <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={pickChapterId} onValueChange={setPickChapterId}>
                  <SelectTrigger className="h-8 text-xs col-span-2 sm:col-span-1">
                    <SelectValue placeholder="Select Chapter" />
                  </SelectTrigger>
                  <SelectContent>
                    {pickChapters.map((ch) => (
                      <SelectItem key={ch.id} value={ch.id}>{ch.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Source Type Tabs */}
              <div className="grid grid-cols-3 gap-1.5">
                <Button
                  size="sm"
                  variant={pickSource === 'explanations' ? 'default' : 'outline'}
                  className="h-7 text-[11px] gap-1"
                  onClick={() => setPickSource('explanations')}
                >
                  <BookOpen className="h-3 w-3" /> Main ({dbItems.explanations.length})
                </Button>
                <Button
                  size="sm"
                  variant={pickSource === 'creative' ? 'default' : 'outline'}
                  className="h-7 text-[11px] gap-1"
                  onClick={() => setPickSource('creative')}
                >
                  <Lightbulb className="h-3 w-3" /> CQ ({dbItems.creativeQuestions.length})
                </Button>
                <Button
                  size="sm"
                  variant={pickSource === 'mcq' ? 'default' : 'outline'}
                  className="h-7 text-[11px] gap-1"
                  onClick={() => setPickSource('mcq')}
                >
                  <CheckSquare className="h-3 w-3" /> MCQ ({dbItems.mcqQuestions.length})
                </Button>
              </div>

              <div className="relative">
                <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={pickSearch}
                  onChange={(e) => setPickSearch(e.target.value)}
                  placeholder="প্রশ্ন খুঁজুন..."
                  className="h-8 pl-8 text-xs"
                />
              </div>

              <div className="max-h-[340px] overflow-y-auto space-y-2 pr-1">
                {dbLoading ? (
                  <p className="text-xs text-muted-foreground text-center py-8">Loading questions...</p>
                ) : filteredDbList.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-8">এই অধ্যায়ে কোনো প্রশ্ন পাওয়া যায়নি।</p>
                ) : (
                  filteredDbList.map((item, idx) => (
                    <div key={item.id || idx} className="rounded-lg border p-2.5 bg-background space-y-1.5 hover:border-emerald-400 transition-colors">
                      <div className="text-xs leading-relaxed line-clamp-3">
                        <MathRenderer content={item.question || item.stem || ''} />
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-muted-foreground">
                          {item.section ? `অনুশীলনী ${item.section}` : item.board_name ? `${item.board_name} ${item.exam_year || ''}` : `#${idx + 1}`}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 text-[11px] px-2 text-emerald-600 border-emerald-300 hover:bg-emerald-50"
                          onClick={() => {
                            if (pickSource === 'explanations') addFromDbExplanation(item)
                            else if (pickSource === 'creative') addFromDbCreative(item)
                            else addFromDbMcq(item)
                          }}
                        >
                          <Plus className="h-3 w-3 mr-1" /> Add
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* RIGHT SIDE: Instant Question Paper Preview (always visible + print-ready) */}
        <div className="lg:col-span-6 lg:sticky lg:top-4 print:static print:col-span-12">
          <div className="no-print flex items-center justify-between bg-card px-4 py-2 rounded-t-xl border border-b-0">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Eye className="h-4 w-4 text-emerald-600" />
              <span>Question Preview</span>
              <Badge variant="secondary" className="text-[11px]">
                {toBn(totalSelectedQuestions)} টি প্রশ্ন
              </Badge>
            </div>
            <span className="text-[11px] text-muted-foreground">
              {columns === 2 ? '২ কলাম লেআউট' : '১ কলাম লেআউট'}
            </span>
          </div>

          <div className="rounded-b-xl border bg-muted/30 p-3 sm:p-4 lg:max-h-[calc(100vh-8.5rem)] lg:overflow-y-auto print:max-h-none print:overflow-visible print:border-0 print:bg-white print:p-0 print:rounded-none">
            <div
              id="exam-paper-sheet"
              className="mx-auto max-w-[850px] bg-white text-black p-5 sm:p-8 rounded-lg border shadow-xs print:shadow-none print:border-0 print:p-0 print:max-w-none min-h-[520px]"
            >
              {/* Paper Header */}
              <div className="text-center space-y-0.5 border-b-2 border-black pb-2.5 mb-3 relative">
                {setLabel && (
                  <span className="absolute right-0 top-0 text-xs sm:text-sm font-bold border border-black px-2 py-0.5">
                    {setLabel}
                  </span>
                )}
                {schoolName && (
                  <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">{schoolName}</h1>
                )}
                <h2 className="text-base sm:text-lg font-bold">{examTitle}</h2>
                <p className="text-sm font-semibold">শ্রেণি: {classNameLabel}</p>
                <div className="flex items-center justify-between text-xs sm:text-sm font-semibold pt-1">
                  <span>সময়: {duration}</span>
                  <span>বিষয়: {subjectNameLabel}{subjectCode ? ` (বিষয় কোড: ${subjectCode})` : ''}</span>
                  <span>পূর্ণমান: {fullMarks}</span>
                </div>
                {generalNote && (
                  <p className="text-[11px] sm:text-xs pt-1 text-center font-medium">{generalNote}</p>
                )}
              </div>

              {/* Empty state hint on screen */}
              {totalSelectedQuestions === 0 && (
                <div className="print:hidden border border-dashed border-gray-300 rounded-lg py-16 px-4 text-center text-xs text-gray-500">
                  বাম পাশ থেকে প্রশ্ন যুক্ত করলে এখানে প্রশ্নপত্রের তাৎক্ষণিক প্রিভিউ দেখা যাবে।
                </div>
              )}

              {/* Paper Sections */}
              <div
                className={
                  columns === 2
                    ? 'columns-1 md:columns-2 print:columns-2 gap-6 [column-rule:1px_solid_#000] space-y-4'
                    : 'space-y-4'
                }
              >
                {sections.map((sec) => {
                  if (sec.questions.length === 0) return null
                  return (
                    <div key={sec.id} className="space-y-2.5 break-inside-avoid-column">
                      <div className="text-center">
                        <h3 className="text-sm sm:text-base font-bold underline underline-offset-4">
                          {sec.title}
                        </h3>
                        {(sec.instruction || sec.marksSummary) && (
                          <div className="flex items-center justify-between text-xs font-semibold mt-1">
                            <span>{sec.instruction}</span>
                            {sec.marksSummary && <span>{sec.marksSummary}</span>}
                          </div>
                        )}
                      </div>

                      <div className="space-y-3">
                        {sec.questions.map((q) => {
                          runningNum += 1
                          const qNumBn = toBn(runningNum)

                          return (
                            <div key={q.uid} className="text-xs sm:text-[13px] leading-relaxed break-inside-avoid">
                              {q.kind === 'creative' ? (
                                <div className="space-y-1">
                                  <div className="flex items-start gap-2">
                                    <span className="font-bold shrink-0">{qNumBn}.</span>
                                    <div className="flex-1">
                                      <MathRenderer content={q.stem} />
                                    </div>
                                  </div>
                                  {q.subQuestions && q.subQuestions.length > 0 && (
                                    <div className="pl-5 space-y-1">
                                      {q.subQuestions.map((sq, sIdx) => (
                                        <div key={sIdx} className="flex items-start justify-between gap-3">
                                          <div className="flex items-start gap-1.5 flex-1">
                                            <span className="font-semibold shrink-0">{sq.label}.</span>
                                            <div className="flex-1">
                                              <MathRenderer content={sq.text} />
                                            </div>
                                          </div>
                                          <span className="font-semibold shrink-0">{sq.marks}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ) : q.kind === 'mcq' ? (
                                <div className="space-y-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-start gap-1.5 flex-1">
                                      <span className="font-bold shrink-0">{qNumBn}.</span>
                                      <div className="flex-1">
                                        <MathRenderer content={q.stem} />
                                      </div>
                                    </div>
                                    {q.marks && <span className="font-semibold shrink-0">{q.marks}</span>}
                                  </div>
                                  {q.options && q.options.length > 0 && (
                                    <div className="pl-5 grid grid-cols-2 gap-x-4 gap-y-0.5">
                                      {q.options.map((opt) => (
                                        <div key={opt.label} className="flex items-start gap-1">
                                          <span className="shrink-0">{opt.label})</span>
                                          <MathRenderer content={opt.text} />
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex items-start gap-2 flex-1">
                                    <span className="font-bold shrink-0">{qNumBn}.</span>
                                    <div className="flex-1">
                                      <MathRenderer content={q.stem} />
                                    </div>
                                  </div>
                                  {q.marks && <span className="font-semibold shrink-0">{q.marks}</span>}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
