import { NextRequest, NextResponse } from 'next/server'
import { prisma, toDoc } from '@/lib/db'

export const dynamic = 'force-dynamic'

// GET all categories with subcategories
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const includeSubcategories = searchParams.get('includeSubcategories') === 'true'
    const all = searchParams.get('all') === 'true'

    const categories = await prisma.category.findMany({
      where: all ? {} : { isActive: true },
      orderBy: { order: 'asc' },
      ...(includeSubcategories
        ? {
            include: {
              subcategories: {
                where: all ? {} : { isActive: true },
                orderBy: { order: 'asc' },
              },
            },
          }
        : {}),
    })

    return NextResponse.json(toDoc(categories))
  } catch (error) {
    console.error('Error fetching categories:', error)
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 })
  }
}

// POST create new category
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, slug, description, icon, color, order, isActive } = body

    if (!name?.trim() || !slug?.trim()) {
      return NextResponse.json({ error: 'Name and slug are required' }, { status: 400 })
    }

    const category = await prisma.category.create({
      data: {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        description: description?.trim() || '',
        icon: icon || 'GraduationCap',
        color: color || 'from-emerald-500 to-teal-600',
        order: order ?? 0,
        isActive: isActive ?? true,
      },
    })

    return NextResponse.json(toDoc(category), { status: 201 })
  } catch (error: unknown) {
    console.error('Error creating category:', error)
    const message = (error as { code?: string })?.code === 'P2002'
      ? 'A category with this name or slug already exists'
      : 'Failed to create category'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
