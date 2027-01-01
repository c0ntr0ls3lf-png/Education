import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET() {
  try {
    const [
      totalClasses,
      totalSubjects,
      totalChapters,
      totalExplanations,
      totalCreativeQuestions,
      totalMcqQuestions,
      totalUsers,
      totalExams,
      totalExamAttempts,
      totalTestimonials,
      totalFaqs,
    ] = await Promise.all([
      prisma.class.count({ where: { isActive: true } }),
      prisma.subject.count({ where: { isActive: true } }),
      prisma.chapter.count({ where: { isActive: true } }),
      prisma.explanation.count({ where: { isActive: true } }),
      prisma.creativeQuestion.count({ where: { isActive: true } }),
      prisma.mcqQuestion.count({ where: { isActive: true } }),
      prisma.user.count(),
      prisma.exam.count({ where: { isActive: true } }),
      prisma.examAttempt.count(),
      prisma.testimonial.count({ where: { isActive: true } }),
      prisma.fAQ.count({ where: { isActive: true } }),
    ]);

    const totalQuestions = totalExplanations + totalCreativeQuestions + totalMcqQuestions;

    return NextResponse.json({
      totalClasses,
      totalSubjects,
      totalChapters,
      totalExplanations,
      totalCreativeQuestions,
      totalMcqQuestions,
      totalQuestions,
      totalUsers,
      totalExams,
      totalExamAttempts,
      totalTestimonials,
      totalFaqs,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
