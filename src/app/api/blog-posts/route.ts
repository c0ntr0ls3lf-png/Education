import { NextResponse } from 'next/server'
import { prisma, toDoc } from '@/lib/db'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const all = searchParams.get('all') === 'true'

    const posts = await prisma.blogPost.findMany({
      where: all ? {} : { isActive: true },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(toDoc(posts))
  } catch (error) {
    console.error('Error fetching blog posts:', error)
    return NextResponse.json({ error: 'Failed to fetch blog posts' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { title, content, coverImage, category, isActive } = body

    if (!title?.trim() || !content?.trim()) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 })
    }

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') + '-' + Date.now().toString().slice(-4)

    const post = await prisma.blogPost.create({
      data: {
        title: title.trim(),
        slug,
        content,
        coverImage: coverImage?.trim() || null,
        category: category?.trim() || 'General',
        isActive: isActive !== false,
      },
    })

    return NextResponse.json(toDoc(post))
  } catch (error) {
    console.error('Error creating blog post:', error)
    return NextResponse.json({ error: 'Failed to create blog post' }, { status: 500 })
  }
}
