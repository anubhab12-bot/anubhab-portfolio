import * as path from 'path';
import * as dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();
import * as readline from 'readline';
import * as mongoose from 'mongoose';
import * as argon2 from 'argon2';
import { AdminUser, AdminUserSchema } from '../modules/auth/admin-user.schema';

function prompt(question: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    if (hidden) {
      const stdout = process.stdout as NodeJS.WriteStream & { write: typeof process.stdout.write };
      const originalWrite = stdout.write.bind(stdout);
      rl.question(question, (answer) => {
        stdout.write = originalWrite;
        stdout.write('\n');
        rl.close();
        resolve(answer.trim());
      });
      stdout.write = () => true;
    } else {
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer.trim());
      });
    }
  });
}

async function run() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI must be set before running seed:owner.');
  }

  await mongoose.connect(mongoUri);
  try {
    const AdminUserModel = mongoose.model(AdminUser.name, AdminUserSchema);
    const existingOwner = await AdminUserModel.findOne({ role: 'owner' }).exec();
    if (existingOwner) {
      console.log('Owner account already exists. Refusing to create a second owner.');
      return;
    }

    const email = (
      process.env.INITIAL_OWNER_EMAIL || (await prompt('Owner email: '))
    ).toLowerCase();
    const password =
      process.env.INITIAL_OWNER_PASSWORD || (await prompt('Owner password (min 12 chars): ', true));

    if (!email || !email.includes('@')) {
      throw new Error('A valid owner email is required.');
    }
    if (!password || password.length < 12) {
      throw new Error('Owner password must be at least 12 characters.');
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });

    await AdminUserModel.create({
      email,
      passwordHash,
      role: 'owner',
      mfaEnabled: false,
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: null,
    });

    console.log(`Initial owner account created for ${email}.`);
    console.log('Remove INITIAL_OWNER_PASSWORD from your environment after seeding.');
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('seed:owner failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
