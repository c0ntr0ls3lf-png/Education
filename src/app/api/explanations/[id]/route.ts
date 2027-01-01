import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const explanation = await prisma.explanation.findUnique({ where: { id } });
    if (!explanation) {
      return NextResponse.json({ error: 'Explanation not found' }, { status: 404 });
    }
    return NextResponse.json(toDoc(explanation));
  } catch (error) {
    console.error('Error fetching explanation:', error);
    return NextResponse.json({ error: 'Failed to fetch explanation' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { id: _id, createdAt, updatedAt, chapter, ...rest } = body;
    const updated = await prisma.explanation.update({
      where: { id },
      data: rest,
    });
    return NextResponse.json(toDoc(updated));
  } catch (error) {
    console.error('Error updating explanation:', error);
    return NextResponse.json({ error: 'Failed to update explanation' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.explanation.delete({ where: { id } });
    return NextResponse.json({ message: 'Explanation deleted successfully' });
  } catch (error) {
    console.error('Error deleting explanation:', error);
    return NextResponse.json({ error: 'Failed to delete explanation' }, { status: 500 });
  }
}
