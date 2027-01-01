'use client'

interface QuestionBadgesProps {
  board_name?: string | null
  boardName?: string | null
  board?: string | null
  schoolName?: string | null
  exam_year?: number | null
  questionYear?: number | null
  year?: string | number | null
  sourceType?: string | null
  showHighlight?: boolean
}

const BOARD_SHORT_NAMES: Record<string, string> = {
  'dhaka board': 'ঢা. বো.',
  'dhaka': 'ঢা. বো.',
  'rajshahi board': 'রা. বো.',
  'rajshahi': 'রা. বো.',
  'cumilla board': 'কু. বো.',
  'comilla board': 'কু. বো.',
  'cumilla': 'কু. বো.',
  'chittagong board': 'চ. বো.',
  'chattogram board': 'চ. বো.',
  'chittagong': 'চ. বো.',
  'dinajpur board': 'দি. বো.',
  'dinajpur': 'দি. বো.',
  'sylhet board': 'সি. বো.',
  'sylhet': 'সি. বো.',
  'barisal board': 'ব. বো.',
  'barishal board': 'ব. বো.',
  'barisal': 'ব. বো.',
  'jessore board': 'য. বো.',
  'jashore board': 'য. বো.',
  'jessore': 'য. বো.',
  'mymensingh board': 'ম. বো.',
  'mymensingh': 'ম. বো.',
  'madrasah board': 'মা. বো.',
  'technical board': 'কা. বো.',
}

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯']

function toBnDigits(val: string | number): string {
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)])
}

function formatShortYear(y: string): string {
  const clean = y.trim()
  if (/^\d{4}$/.test(clean)) return `'${toBnDigits(clean.slice(-2))}`
  if (/^\d{2}$/.test(clean)) return `'${toBnDigits(clean)}`
  return toBnDigits(clean)
}

/**
 * Displays source metadata badges for a question:
 * - Individual Boards -> short name + short year(s), e.g. [ঢা. বো. '১৯] or [ঢা. বো. : '১৯, '২০]
 * - All Boards -> full name, e.g. [সকল বোর্ড ২০১৮]
 * - Schools -> full name, e.g. [শেরপুর সরকারি ভিক্টোরিয়া একাডেমি, শেরপুর]
 */
export default function QuestionBadges({
  board_name,
  boardName,
  board,
  schoolName,
  exam_year,
  questionYear,
  year,
  sourceType,
  showHighlight = true,
}: QuestionBadgesProps) {
  const resolvedName = (board_name || boardName || board || schoolName || '').trim()
  const rawYear = exam_year ?? questionYear ?? year ?? null
  const yearList = rawYear !== null && rawYear !== undefined
    ? String(rawYear).split(',').map((s) => s.trim()).filter(Boolean)
    : []
  const firstNumericYear = yearList.length > 0 ? parseInt(yearList[0], 10) : NaN

  if (!resolvedName && yearList.length === 0 && !sourceType) return null

  const currentYear = new Date().getFullYear()
  const isCurrentYearBoard =
    showHighlight &&
    sourceType === 'board' &&
    firstNumericYear === currentYear

  const lower = resolvedName.toLowerCase()
  const isAllBoards =
    lower === 'all boards' ||
    lower === 'all board' ||
    resolvedName.includes('সকল বোর্ড')
  const shortBoard = BOARD_SHORT_NAMES[lower] || null

  let badgeLabel = ''
  if (isAllBoards) {
    const fullYears = yearList.map((y) => toBnDigits(y)).join(', ')
    badgeLabel = fullYears ? `[সকল বোর্ড ${fullYears}]` : `[সকল বোর্ড]`
  } else if (shortBoard && sourceType !== 'school') {
    if (yearList.length > 1) {
      badgeLabel = `[${shortBoard} : ${yearList.map(formatShortYear).join(', ')}]`
    } else if (yearList.length === 1) {
      badgeLabel = `[${shortBoard} ${formatShortYear(yearList[0])}]`
    } else {
      badgeLabel = `[${shortBoard}]`
    }
  } else if (resolvedName) {
    const fullYears = yearList.map((y) => toBnDigits(y)).join(', ')
    badgeLabel = fullYears && sourceType === 'board'
      ? `[${resolvedName} ${fullYears}]`
      : `[${resolvedName}]`
  } else if (yearList.length > 0) {
    badgeLabel = `[${yearList.map(toBnDigits).join(', ')}]`
  }

  if (!badgeLabel && !isCurrentYearBoard) return null

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {badgeLabel && (
        <span
          className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-semibold border bg-indigo-50/70 text-indigo-700 border-indigo-100 dark:bg-indigo-950/20 dark:text-indigo-300 dark:border-indigo-900/30 shadow-sm transition-all duration-300 hover:scale-[1.02] hover:bg-indigo-100/50"
        >
          {badgeLabel}
        </span>
      )}

      {isCurrentYearBoard && (
        <span
          className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold border bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30 shadow-sm animate-pulse"
        >
          🔥 Latest Board Question
        </span>
      )}
    </div>
  )
}
