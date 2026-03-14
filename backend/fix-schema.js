import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function addAccumulatedTimeColumn() {
  try {
    console.log('Adding accumulatedTime column to Ticket table...');
    
    // Execute raw SQL to add the column if it doesn't exist
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "Ticket" 
      ADD COLUMN IF NOT EXISTS "accumulatedTime" DOUBLE PRECISION NOT NULL DEFAULT 0;
    `);
    
    console.log(' Column added successfully!');
  } catch (error) {
    console.error(' Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

addAccumulatedTimeColumn();
