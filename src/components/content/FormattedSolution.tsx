'use client'

import React from 'react'
import { MathRenderer } from '@/components/exam/MathRenderer'

/**
 * Splits a solution string into rows (<br> or \n) and renders:
 * - Row 1 from the left edge (e.g. "সমাধান : ...")
 * - Row 2+ indented to align right after "সমাধান : " (62px)
 */
export function FormattedSolution({
  content,
  className = 'text-sm leading-relaxed text-foreground/90',
}: {
  content: string
  className?: string
}) {
  if (!content) return null

  const rawLines = content
    .split(/<br\s*\/?>|\r?\n/gi)
    .map((l) => l.trim())
    .filter(Boolean)

  if (rawLines.length <= 1) {
    return <MathRenderer content={content} className={className} />
  }

  return (
    <div className={`space-y-1 ${className}`}>
      {rawLines.map((line, idx) => (
        <div
          key={idx}
          className={idx === 0 ? '' : 'pl-[62px]'}
        >
          <MathRenderer content={line} />
        </div>
      ))}
    </div>
  )
}
