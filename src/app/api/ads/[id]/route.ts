import { NextRequest, NextResponse } from 'next/server';
import { prisma, toDoc } from '@/lib/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const ad = await prisma.adZone.findUnique({ where: { id } });
    if (!ad) {
      return NextResponse.json({ error: 'Ad zone not found' }, { status: 404 });
    }
    return NextResponse.json(toDoc(ad));
  } catch (error) {
    console.error('Error fetching ad zone:', error);
    return NextResponse.json({ error: 'Failed to fetch ad zone' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { id: _id, createdAt, updatedAt, ...rest } = body;
    const updated = await prisma.adZone.update({ where: { id }, data: rest });
    return NextResponse.json(toDoc(updated));
  } catch (error) {
    console.error('Error updating ad zone:', error);
    return NextResponse.json({ error: 'Failed to update ad zone' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.adZone.delete({ where: { id } });
    return NextResponse.json({ message: 'Ad zone deleted successfully' });
  } catch (error) {
    console.error('Error deleting ad zone:', error);
    return NextResponse.json({ error: 'Failed to delete ad zone' }, { status: 500 });
  }
}
