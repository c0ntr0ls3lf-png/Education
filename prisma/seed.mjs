import { PrismaClient } from '@prisma/client';
import { createHash } from 'crypto';

const prisma = new PrismaClient();

function hashPassword(password) {
  return createHash('sha256').update(password + 'edulms_salt').digest('hex');
}

async function main() {
  console.log('🌱 Seeding PostgreSQL database...');

  // 1. Seed Users
  const existingAdmin = await prisma.user.findUnique({ where: { email: 'admin@edu.com' } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        email: 'admin@edu.com',
        name: 'Admin User',
        role: 'admin',
        password: hashPassword('admin'),
        emailVerified: true,
        provider: 'credentials',
        isProfileComplete: true,
      },
    });
    console.log('✅ Admin user created: admin@edu.com / admin');
  }

  const existingStudent = await prisma.user.findUnique({ where: { email: 'student@edu.com' } });
  if (!existingStudent) {
    await prisma.user.create({
      data: {
        email: 'student@edu.com',
        name: 'Demo Student',
        role: 'student',
        password: hashPassword('student123'),
        emailVerified: true,
        provider: 'credentials',
        isProfileComplete: true,
      },
    });
    console.log('✅ Demo student created: student@edu.com / student123');
  }

  // 2. Seed Categories & Subcategories if empty
  const categoryCount = await prisma.category.count();
  if (categoryCount === 0) {
    const academic = await prisma.category.create({
      data: {
        name: 'Academic Curriculum',
        slug: 'academic-curriculum',
        description: 'Structured learning for Class 1 to 12',
        icon: 'graduation-cap',
        color: '#10B981',
        order: 1,
      },
    });

    const primary = await prisma.subcategory.create({
      data: { categoryId: academic.id, name: 'Primary Education', description: 'Classes 1-5', order: 1 },
    });
    const secondary = await prisma.subcategory.create({
      data: { categoryId: academic.id, name: 'Secondary Education', description: 'Classes 6-10', order: 2 },
    });
    const higher = await prisma.subcategory.create({
      data: { categoryId: academic.id, name: 'Higher Secondary Education', description: 'Classes 11-12', order: 3 },
    });

    const colors = ['#EF4444','#F97316','#F59E0B','#84CC16','#22C55E','#14B8A6','#06B6D4','#3B82F6','#6366F1','#8B5CF6','#A855F7','#EC4899'];
    const subjectMap = {
      1: ['Mathematics','English','EVS'],
      5: ['Mathematics','English','EVS','Science'],
      6: ['Mathematics','English','Science','Social Science','Hindi'],
      8: ['Mathematics','English','Science','Social Science','Hindi'],
      9: ['Mathematics','English','Science','Social Science','Hindi'],
      10: ['Physics','Chemistry','Mathematics','English','Biology'],
      11: ['Physics','Chemistry','Mathematics','English','Biology','Computer Science'],
      12: ['Physics','Chemistry','Mathematics','English','Biology','Computer Science'],
    };

    for (let i = 1; i <= 12; i++) {
      const subId = i <= 5 ? primary.id : i <= 10 ? secondary.id : higher.id;
      const cls = await prisma.class.create({
        data: {
          name: `Class ${i}`,
          slug: `class-${i}`,
          number: i,
          description: `Educational content for Class ${i} students`,
          icon: String(i),
          color: colors[i - 1],
          order: i,
          categoryId: academic.id,
          subcategoryId: subId,
        },
      });

      const subjects = subjectMap[i] || [];
      for (let j = 0; j < subjects.length; j++) {
        const subj = await prisma.subject.create({
          data: {
            name: subjects[j],
            slug: `${subjects[j].toLowerCase().replace(/\s+/g, '-')}-class-${i}`,
            classId: cls.id,
            description: `${subjects[j]} for Class ${i}`,
            icon: 'book-open',
            color: colors[(i + j) % 12],
            order: j + 1,
          },
        });

        if (i === 10 && subjects[j] === 'Physics') {
          const chapters = [
            { name: 'Motion', slug: 'motion', desc: 'Study of motion, velocity, acceleration' },
            { name: 'Electricity', slug: 'electricity', desc: "Electric current, resistance, Ohm's law" },
            { name: 'Light', slug: 'light', desc: 'Reflection, refraction, lenses' },
          ];
          for (let k = 0; k < chapters.length; k++) {
            await prisma.chapter.create({
              data: {
                name: chapters[k].name,
                slug: chapters[k].slug,
                subjectId: subj.id,
                description: chapters[k].desc,
                icon: 'file-text',
                color: colors[(i + j + k) % 12],
                order: k + 1,
              },
            });
          }
        }
      }
    }
    console.log('✅ Classes, subjects, and chapters seeded');
  }

  console.log('🎉 Seed completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
