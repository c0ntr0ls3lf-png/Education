'use client'

import { useState } from 'react'
import {
  Save, Trash2, X, Plus, GripVertical, ChevronDown, ChevronRight,
  Lightbulb, Youtube, FileText, UploadCloud, CheckCircle2, ArrowUp, ArrowDown
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import QuestionEditor from './QuestionEditor'
import { htmlToPlainText } from '@/lib/html-utils'
import { parseSolutions, serializeSolutions } from '@/lib/solution-utils'

export interface SubQuestion {
  id: string
  label: string      // ক, খ, গ...
  question: string
  solution: string
  videoUrl: string
}

export interface McqOptionItem {
  label: string
  text: string
}

export interface ExplanationFormData {
  type: 'single' | 'group' | 'mcq'
  section?: string
  question: string
  solution: string
  videoUrl: string
  difficulty: string
  order: number | ''
  isActive: boolean
  subQuestions: string // JSON representation of SubQuestion[] or McqPayload
}

interface ExplanationEditorProps {
  initialData?: Partial<ExplanationFormData>
  chapterId: string
  chapterSections?: string[]
  onSave: (data: ExplanationFormData) => void
  onDelete?: () => void
  onCancel: () => void
  isSaving?: boolean
}

const EMPTY_EXP: ExplanationFormData = {
  type: 'single',
  section: '',
  question: '',
  solution: '',
  videoUrl: '',
  difficulty: 'medium',
  order: 0,
  isActive: true,
  subQuestions: '[]',
}

export default function ExplanationEditor({
  initialData, chapterId, chapterSections = [], onSave, onDelete, onCancel, isSaving,
}: ExplanationEditorProps) {
  const [form, setForm] = useState<ExplanationFormData>(() => {
    const merged = { ...EMPTY_EXP, ...initialData }
    const parsedSingle = parseSolutions(merged.solution)
    return { ...merged, solution: parsedSingle.main }
  })
  const [singleAlts, setSingleAlts] = useState<string[]>(() =>
    parseSolutions(initialData?.solution).alternatives
  )
  const [subQuestionList, setSubQuestionList] = useState<SubQuestion[]>(() => {
    try {
      const parsed = JSON.parse(initialData?.subQuestions || '[]')
      if (!Array.isArray(parsed)) return []
      return parsed.map((sq: SubQuestion) => ({
        ...sq,
        solution: parseSolutions(sq.solution).main,
      }))
    } catch {
      return []
    }
  })
  const [subAlts, setSubAlts] = useState<Record<string, string[]>>(() => {
    try {
      const parsed = JSON.parse(initialData?.subQuestions || '[]')
      if (!Array.isArray(parsed)) return {}
      const map: Record<string, string[]> = {}
      for (const sq of parsed as SubQuestion[]) {
        const alts = parseSolutions(sq.solution).alternatives
        if (alts.length > 0) map[sq.id] = alts
      }
      return map
    } catch {
      return {}
    }
  })
  const [mcqStem, setMcqStem] = useState<string>(() => {
    try {
      const parsed = JSON.parse(initialData?.subQuestions || '{}')
      return parsed?.kind === 'mcq' ? (parsed.stem || '') : ''
    } catch {
      return ''
    }
  })
  const [mcqOptions, setMcqOptions] = useState<McqOptionItem[]>(() => {
    try {
      const parsed = JSON.parse(initialData?.subQuestions || '{}')
      if (parsed?.kind === 'mcq' && Array.isArray(parsed.options)) {
        return parsed.options
      }
    } catch {
      /* ignore */
    }
    return [
      { label: 'ক', text: '' },
      { label: 'খ', text: '' },
      { label: 'গ', text: '' },
      { label: 'ঘ', text: '' },
    ]
  })
  const [mcqCorrect, setMcqCorrect] = useState<string>(() => {
    try {
      const parsed = JSON.parse(initialData?.subQuestions || '{}')
      return parsed?.kind === 'mcq' ? (parsed.correctAnswer || 'ক') : 'ক'
    } catch {
      return 'ক'
    }
  })
  const [openSolutions, setOpenSolutions] = useState<Record<string, boolean>>({})
  const [bulkImportOpen, setBulkImportOpen] = useState(false)
  const [bulkText, setBulkText] = useState('')

  const set = <K extends keyof ExplanationFormData>(key: K, val: ExplanationFormData[K]) =>
    setForm((f) => ({ ...f, [key]: val }))

  const toggleSolution = (id: string) => {
    setOpenSolutions((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const addSubQuestion = () => {
    const bengaliLabels = ['ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ', 'ছ', 'জ', 'ঝ', 'ঞ']
    const nextLabel = bengaliLabels[subQuestionList.length] || String.fromCharCode(97 + subQuestionList.length)
    const newSub: SubQuestion = {
      id: `sub-${Date.now()}-${subQuestionList.length}-${Math.random().toString(36).substr(2, 9)}`,
      label: nextLabel,
      question: '',
      solution: '',
      videoUrl: '',
    }
    setSubQuestionList([...subQuestionList, newSub])
    setOpenSolutions((prev) => ({ ...prev, [newSub.id]: true }))
  }

  const updateSubQuestion = (subId: string, field: keyof SubQuestion, val: string) => {
    setSubQuestionList((list) =>
      list.map((sub) => (sub.id === subId ? { ...sub, [field]: val } : sub))
    )
  }

  const removeSubQuestion = (subId: string) => {
    setSubQuestionList((list) => list.filter((sub) => sub.id !== subId))
  }

  const moveSubQuestion = (idx: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? idx - 1 : idx + 1
    if (newIdx < 0 || newIdx >= subQuestionList.length) return
    const updated = [...subQuestionList]
    const temp = updated[idx]
    updated[idx] = updated[newIdx]
    updated[newIdx] = temp
    setSubQuestionList(updated)
  }

  const handleBulkImport = () => {
    if (!bulkText.trim()) return

    const lines = bulkText.split('\n')
    const parsedSubs: SubQuestion[] = []
    let firstLine = ''

    for (let line of lines) {
      line = line.trim()
      if (!line) continue

      // If it is the first line and not starting with a sub-question pattern
      if (!firstLine && !line.match(/^([কখগঘঙচছজঝঞa-gA-G])[\)\.\-\s]/)) {
        firstLine = line
        continue
      }

      const subMatch = line.match(/^([কখগঘঙচছজঝঞa-gA-G])[\)\.\-\s]+(.*)$/)
      if (subMatch) {
        parsedSubs.push({
          id: `sub-${Date.now()}-${parsedSubs.length}-${Math.random().toString(36).substr(2, 9)}`,
          label: subMatch[1],
          question: subMatch[2].trim(),
          solution: '',
          videoUrl: '',
        })
      } else {
        const inlineSubs = [...line.matchAll(/([কখগঘঙচছজঝঞa-gA-G])[\)\.\-\s]+([^কখগঘঙচছজঝঞa-gA-G\n\r]*?)(?=(?:\s*[কখগঘঙচছজঝঞa-gA-G][\)\.\-\s])|$)/g)]
        if (inlineSubs.length > 0) {
          inlineSubs.forEach((m, idx) => {
            parsedSubs.push({
              id: `sub-${Date.now()}-${parsedSubs.length + idx}-${Math.random().toString(36).substr(2, 9)}`,
              label: m[1],
              question: m[2].trim(),
              solution: '',
              videoUrl: '',
            })
          })
        } else {
          const bengaliLabels = ['ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ', 'ছ', 'জ', 'ঝ', 'ঞ']
          parsedSubs.push({
            id: `sub-${Date.now()}-${parsedSubs.length}-${Math.random().toString(36).substr(2, 9)}`,
            label: bengaliLabels[parsedSubs.length] || String.fromCharCode(97 + parsedSubs.length),
            question: line,
            solution: '',
            videoUrl: '',
          })
        }
      }
    }

    if (firstLine) {
      set('question', firstLine)
    }
    setSubQuestionList([...subQuestionList, ...parsedSubs])
    setBulkText('')
    setBulkImportOpen(false)
  }

  const handleSave = () => {
    const serializedSubs = subQuestionList.map((sq) => ({
      ...sq,
      solution: serializeSolutions(sq.solution, subAlts[sq.id] || []),
    }))
    const serializedSubPayload =
      form.type === 'group'
        ? JSON.stringify(serializedSubs)
        : form.type === 'mcq'
        ? JSON.stringify({
            kind: 'mcq',
            stem: mcqStem.trim() || null,
            options: mcqOptions,
            correctAnswer: mcqCorrect,
          })
        : '[]'

    const finalForm = {
      ...form,
      solution: form.type !== 'group' ? serializeSolutions(form.solution, singleAlts) : form.solution,
      subQuestions: serializedSubPayload,
      order: form.order === '' ? 0 : (parseInt(form.order as any) || 0)
    };

    if (form.type === 'group') {
      if (subQuestionList.length === 0) {
        alert('Add at least one sub-question (ক, খ, গ...)');
        return;
      }
      if (!htmlToPlainText(finalForm.question)) {
        finalForm.question = subQuestionList[0]?.question || 'Group question';
      }
    } else if (form.type === 'mcq') {
      if (!htmlToPlainText(finalForm.question)) {
        alert('MCQ question body is required');
        return;
      }
      if (mcqOptions.some((o) => !o.text.trim())) {
        alert('Please fill all 4 MCQ options (ক, খ, গ, ঘ)');
        return;
      }
    } else if (!htmlToPlainText(finalForm.question)) {
      alert('Question body is required');
      return;
    }

    onSave(finalForm);
  };

  const isGroup = form.type === 'group'
  const isMcq = form.type === 'mcq'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pr-8">
        <h3 className="text-lg font-bold">
          {initialData?.question ? 'Edit Main Book Q&A' : 'New Main Book Q&A'}
        </h3>
      </div>

      {/* Options Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between pb-3 border-b">
        <div className="space-y-0.5">
          <Label className="text-xs font-semibold text-muted-foreground">Question Layout Type</Label>
          <p className="text-[10px] text-muted-foreground/80">Group layout is perfect for subdivisions (e.g. 1. ক, খ, গ)</p>
        </div>
        <div className="flex gap-2 items-center">
          {isGroup && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setBulkImportOpen(true)}
              className="h-8 gap-1 border-dashed border-teal-500/50 hover:bg-teal-50 text-teal-600 dark:text-teal-400 text-xs"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Bulk Import
            </Button>
          )}
          <div className="flex rounded-lg border bg-muted/40 p-0.5">
            <button
              type="button"
              onClick={() => set('type', 'single')}
              className={cn(
                "px-3 py-1 text-xs font-medium rounded-md transition-all",
                form.type === 'single' ? "bg-white dark:bg-gray-800 text-foreground shadow-sm font-semibold" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Single Question
            </button>
            <button
              type="button"
              onClick={() => set('type', 'group')}
              className={cn(
                "px-3 py-1 text-xs font-medium rounded-md transition-all",
                isGroup ? "bg-white dark:bg-gray-800 text-foreground shadow-sm font-semibold" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Group / Section
            </button>
            <button
              type="button"
              onClick={() => set('type', 'mcq')}
              className={cn(
                "px-3 py-1 text-xs font-medium rounded-md transition-all",
                isMcq ? "bg-white dark:bg-gray-800 text-emerald-600 dark:text-emerald-400 shadow-sm font-semibold" : "text-muted-foreground hover:text-foreground"
              )}
            >
              MCQ (ক–ঘ)
            </button>
          </div>
        </div>
      </div>

      {/* Main Question / Instruction Field */}
      <div className="space-y-3">
        <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          {isGroup ? "Heading / Instruction" : "Question Body"}
        </Label>
        <QuestionEditor
          value={form.question}
          onChange={(v) => set('question', v)}
          label=""
          placeholder={isGroup ? "e.g. ১. সূত্রের সাহায্যে বর্গ নির্ণয় করো:" : "Enter the question body..."}
          minHeight={100}
        />
      </div>

      {/* IF MCQ: Show Optional Stem + 4 Options (ক, খ, গ, ঘ) + Correct Answer */}
      {isMcq && (
        <div className="space-y-4 p-4 rounded-xl border border-emerald-500/20 bg-emerald-50/20 dark:bg-emerald-950/10">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">
              উদ্দীপক / তথ্য (Stem — Optional)
            </Label>
            <Input
              className="h-9 text-sm"
              placeholder="যেমন: নিচের তথ্যের আলোকে প্রশ্নের উত্তর দাও: a = √3 এবং b = √12"
              value={mcqStem}
              onChange={(e) => setMcqStem(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {mcqOptions.map((opt, idx) => (
              <div key={opt.label} className="space-y-1">
                <Label className="text-xs font-semibold text-muted-foreground">
                  অপশন {opt.label})
                </Label>
                <Input
                  className="h-9 text-sm"
                  placeholder={`Option ${opt.label} (supports $LaTeX$)`}
                  value={opt.text}
                  onChange={(e) =>
                    setMcqOptions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, text: e.target.value } : item))
                    )
                  }
                />
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              সঠিক উত্তর (Correct Answer)
            </Label>
            <div className="flex gap-2">
              {mcqOptions.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setMcqCorrect(opt.label)}
                  className={cn(
                    'px-4 py-1.5 rounded-lg text-xs font-bold border transition-all',
                    mcqCorrect === opt.label
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-background text-muted-foreground border-border hover:border-emerald-400'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* IF SINGLE or MCQ: Show Solution & Video */}
      {!isGroup && (
        <div className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Solution / Explanation
              </Label>
              <Button
                type="button"
                variant={openSolutions['single'] ? 'default' : 'outline'}
                size="sm"
                onClick={() => toggleSolution('single')}
                className={cn(
                  'h-7 text-xs gap-1',
                  openSolutions['single']
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-0'
                    : 'text-emerald-600 border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/20'
                )}
              >
                <Lightbulb className="h-3 w-3" />
                {openSolutions['single'] ? 'Hide Solution' : 'Add Solution'}
              </Button>
            </div>
            {openSolutions['single'] && (
              <div className="space-y-3">
                <QuestionEditor
                  value={form.solution}
                  onChange={(v) => set('solution', v)}
                  label=""
                  placeholder="Enter the detailed solution or explanation..."
                  minHeight={150}
                />
                {singleAlts.map((altVal, altIdx) => (
                  <div key={altIdx} className="p-3 rounded-lg border border-emerald-200/60 dark:border-emerald-800/40 bg-emerald-50/30 dark:bg-emerald-950/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        বিকল্প সমাধান {altIdx + 1} (Alternative Solution {altIdx + 1})
                      </Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive hover:bg-destructive/10"
                        onClick={() => setSingleAlts((prev) => prev.filter((_, i) => i !== altIdx))}
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <QuestionEditor
                      value={altVal}
                      onChange={(v) =>
                        setSingleAlts((prev) => prev.map((item, i) => (i === altIdx ? v : item)))
                      }
                      label=""
                      placeholder="Write alternative method step-by-step..."
                      minHeight={110}
                    />
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSingleAlts((prev) => [...prev, ''])}
                  className="h-7 text-xs gap-1 border-dashed text-emerald-600 border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Alternative Solution
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              YouTube URL (Video Lecture)
            </Label>
            <div className="relative">
              <Youtube className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                className="h-9 pl-8 text-sm"
                placeholder="https://www.youtube.com/watch?v=..."
                value={form.videoUrl}
                onChange={(e) => set('videoUrl', e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {/* IF GROUP: Show Sub-questions List */}
      {isGroup && (
        <div className="space-y-4 pt-3 border-t">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
              Sub-questions (ক, খ, গ...)
            </Label>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const labels = ['ক', 'খ', 'গ', 'ঘ']
                  const newSubs = labels.map((lbl, idx) => ({
                    id: `sub-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 6)}`,
                    label: lbl,
                    question: '',
                    solution: '',
                    videoUrl: '',
                  }))
                  setSubQuestionList((prev) => [...prev, ...newSubs])
                }}
                className="h-7 text-[11px] px-2 text-emerald-600 border-emerald-300/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
              >
                + ক–ঘ (4)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const labels = ['ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ', 'ছ', 'জ']
                  const newSubs = labels.map((lbl, idx) => ({
                    id: `sub-${Date.now()}-${idx}-${Math.random().toString(36).substr(2, 6)}`,
                    label: lbl,
                    question: '',
                    solution: '',
                    videoUrl: '',
                  }))
                  setSubQuestionList((prev) => [...prev, ...newSubs])
                }}
                className="h-7 text-[11px] px-2 text-emerald-600 border-emerald-300/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
              >
                + ক–জ (8)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addSubQuestion}
                className="h-7 text-xs gap-1 border-dashed text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
              >
                <Plus className="h-3.5 w-3.5" /> Add Sub-question
              </Button>
            </div>
          </div>

          <div className="space-y-4 pl-3 border-l-2 border-muted">
            {subQuestionList.map((sub, sIdx) => {
              const isSubSolOpen = !!openSolutions[sub.id]
              return (
                <div
                  key={sub.id}
                  className="p-4 bg-muted/10 border rounded-xl space-y-3 relative hover:bg-muted/20 transition-all duration-200"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <GripVertical className="h-3.5 w-3.5 text-muted-foreground/30 shrink-0 cursor-grab" />
                      <Input
                        value={sub.label}
                        onChange={(e) => updateSubQuestion(sub.id, 'label', e.target.value)}
                        placeholder="Label"
                        className="h-7 w-12 text-center text-xs font-bold bg-background"
                      />
                      <span className="text-[10px] text-muted-foreground/70">e.g. ক / a</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={sIdx === 0}
                        className="h-6 w-6 text-muted-foreground hover:bg-accent"
                        onClick={() => moveSubQuestion(sIdx, 'up')}
                      >
                        <ArrowUp className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={sIdx === subQuestionList.length - 1}
                        className="h-6 w-6 text-muted-foreground hover:bg-accent"
                        onClick={() => moveSubQuestion(sIdx, 'down')}
                      >
                        <ArrowDown className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive hover:bg-destructive/10"
                        onClick={() => removeSubQuestion(sub.id)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[10px] font-semibold text-muted-foreground">Question Body</Label>
                    <QuestionEditor
                      value={sub.question}
                      onChange={(v) => updateSubQuestion(sub.id, 'question', v)}
                      placeholder="e.g. 2a + 3b"
                      minHeight={60}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row items-end gap-3 pt-1">
                    <div className="flex-1 space-y-1 w-full">
                      <Label className="text-[10px] font-semibold text-muted-foreground">Video URL</Label>
                      <div className="relative">
                        <Youtube className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                        <Input
                          value={sub.videoUrl}
                          onChange={(e) => updateSubQuestion(sub.id, 'videoUrl', e.target.value)}
                          placeholder="Video URL for this part..."
                          className="h-8 pl-7 text-[11px]"
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant={isSubSolOpen ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleSolution(sub.id)}
                      className={cn(
                        'h-8 gap-1 shrink-0 text-xs w-full sm:w-auto',
                        isSubSolOpen
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-0'
                          : 'text-emerald-600 border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/20'
                      )}
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      {isSubSolOpen ? 'Hide Solution' : 'Add Solution'}
                    </Button>
                  </div>

                  {isSubSolOpen && (
                    <div className="pt-2.5 border-t border-emerald-100 dark:border-emerald-900/30 space-y-2.5 animate-in fade-in slide-in-from-top-1 duration-200">
                      <Label className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        Solution for part {sub.label}
                      </Label>
                      <QuestionEditor
                        value={sub.solution}
                        onChange={(v) => updateSubQuestion(sub.id, 'solution', v)}
                        placeholder="Write step-by-step math steps for this sub-question..."
                        minHeight={80}
                      />
                      {(subAlts[sub.id] || []).map((altVal, altIdx) => (
                        <div key={altIdx} className="p-2.5 rounded-lg border border-emerald-200/60 dark:border-emerald-800/40 bg-emerald-50/30 dark:bg-emerald-950/10 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <Label className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                              বিকল্প সমাধান {altIdx + 1} (Alternative {altIdx + 1})
                            </Label>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-5 w-5 text-destructive hover:bg-destructive/10"
                              onClick={() =>
                                setSubAlts((prev) => ({
                                  ...prev,
                                  [sub.id]: (prev[sub.id] || []).filter((_, i) => i !== altIdx),
                                }))
                              }
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                          <QuestionEditor
                            value={altVal}
                            onChange={(v) =>
                              setSubAlts((prev) => ({
                                ...prev,
                                [sub.id]: (prev[sub.id] || []).map((item, i) => (i === altIdx ? v : item)),
                              }))
                            }
                            placeholder="Write alternative method..."
                            minHeight={70}
                          />
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setSubAlts((prev) => ({
                            ...prev,
                            [sub.id]: [...(prev[sub.id] || []), ''],
                          }))
                        }
                        className="h-7 text-[11px] gap-1 border-dashed text-emerald-600 border-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
                      >
                        <Plus className="h-3 w-3" /> Add Alternative Solution
                      </Button>
                    </div>
                  )}
                </div>
              )
            })}

            {subQuestionList.length === 0 && (
              <div className="text-center py-8 border border-dashed rounded-lg bg-card/25">
                <FileText className="h-8 w-8 text-muted-foreground/20 mx-auto mb-1" />
                <p className="text-xs font-semibold text-muted-foreground">No sub-questions added yet</p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={addSubQuestion}
                  className="h-7 text-xs text-emerald-600 hover:bg-emerald-50/50 mt-1.5"
                >
                  Click here to add the first sub-question (ক)
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Metadata Fields (Section, Difficulty & Order) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t pt-4">
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Sub-Tab / Section (যেমন: 3.1, 3.2)</Label>
          {chapterSections.length > 0 ? (
            <Select value={form.section || '__none__'} onValueChange={(v) => set('section', v === '__none__' ? '' : v)}>
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder="Select section" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">None / General</SelectItem>
                {chapterSections.map((sec) => (
                  <SelectItem key={sec} value={sec}>{sec}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Input
              className="h-9 text-sm"
              placeholder="e.g. 3.1, 3.2..."
              value={form.section || ''}
              onChange={(e) => set('section', e.target.value)}
            />
          )}
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Difficulty</Label>
          <Select value={form.difficulty} onValueChange={(v) => set('difficulty', v)}>
            <SelectTrigger className="h-9 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="easy">Easy</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="hard">Hard</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">Order / Position</Label>
          <Input
            type="number"
            className="h-9 text-sm"
            value={form.order}
            onChange={(e) => {
              const val = e.target.value;
              set('order', val === '' ? '' : parseInt(val) || 0);
            }}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-3 pt-2 border-t">
        <Button
          onClick={handleSave}
          disabled={isSaving}
          className="bg-emerald-600 hover:bg-emerald-700 text-white"
        >
          <Save className="h-4 w-4 mr-2" />
          {isSaving ? 'Saving...' : 'Save Question'}
        </Button>
        {onDelete && (
          <Button variant="destructive" onClick={onDelete}>
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
        )}
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>

      {/* --- BULK IMPORT DIALOG --- */}
      <Dialog open={bulkImportOpen} onOpenChange={setBulkImportOpen}>
        <DialogContent className="max-w-2xl bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UploadCloud className="h-5 w-5 text-teal-600" />
              Smart Bulk Question Import
            </DialogTitle>
            <DialogDescription>
              Copy textbook pages and paste them below. The parser automatically structures questions and sub-questions!
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 p-3 rounded-lg text-xs space-y-1 text-emerald-800 dark:text-emerald-300 leading-normal">
              <p className="font-bold flex items-center gap-1.5 mb-1">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Matches Formats like:
              </p>
              <p>• <strong>১. সূত্রের সাহায্যে বর্গ নির্ণয় করো:</strong> (First line: sets main heading/instruction)</p>
              <p>• <strong>ক) 2a + 3b</strong> or <strong>খ. (x + y)</strong> (Matches sub-questions)</p>
              <p>• <strong>ক) \sqrt{5} খ) \sqrt{7}</strong> (Inline sub-questions get automatically parsed!)</p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">Paste Text Here</Label>
              <Textarea
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder="১. সূত্রের সাহায্যে বর্গ নির্ণয় করো:
ক) 2a + 3b
খ) x^2 + 2/y^2"
                rows={10}
                className="font-mono text-xs p-3 leading-relaxed focus-visible:ring-emerald-500/50"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setBulkImportOpen(false)} className="h-9">
              Cancel
            </Button>
            <Button
              onClick={handleBulkImport}
              disabled={!bulkText.trim()}
              className="h-9 bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              Analyze & Import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
