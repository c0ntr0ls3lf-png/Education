'use client'

import React from 'react'

interface WorksheetContainerProps {
  subjectName?: string
  subjectSlug?: string
  chapterName?: string
  activeTab?: string
  children: React.ReactNode
}

/**
 * Clean chapter content container matching the home page typography and color palette.
 */
export default function WorksheetContainer({
  children,
}: WorksheetContainerProps) {
  return (
    <div className="font-sans text-gray-900 dark:text-gray-100">
      {children}
    </div>
  )
}
