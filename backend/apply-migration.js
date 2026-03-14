import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

(async () => {
  try {
    console.log('Applying Prisma migrations...');
    const { stdout, stderr } = await execAsync('npx prisma migrate deploy');
    console.log('STDOUT:', stdout);
    console.log('STDERR:', stderr);
    console.log('✅ Migration applied successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    process.exit(1);
  }
})();
