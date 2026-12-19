import * as path from 'path';
import * as dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();
import * as readline from 'readline';
import * as mongoose from 'mongoose';
import * as argon2 from 'argon2';
import { AdminUser, AdminUserSchema } from '../modules/auth/admin-user.schema';
import { Session, SessionSchema } from '../modules/auth/session.schema';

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
    throw new Error('MONGODB_URI must be set in .env before running reset:owner-password.');
  }

  await mongoose.connect(mongoUri);
  try {
    const AdminUserModel = mongoose.model(AdminUser.name, AdminUserSchema);
    const SessionModel = mongoose.model(Session.name, SessionSchema);

    const owner = await AdminUserModel.findOne({ role: 'owner' }).exec();
    if (!owner) {
      throw new Error('No owner account exists yet. Run `pnpm seed:owner` first.');
    }

    console.log(`Resetting password for owner account: ${owner.email}`);
    const newPassword = await prompt('New password (min 12 chars): ', true);
    const confirmPassword = await prompt('Confirm new password: ', true);

    if (!newPassword || newPassword.length < 12) {
      throw new Error('Password must be at least 12 characters.');
    }
    if (newPassword !== confirmPassword) {
      throw new Error('Passwords do not match.');
    }

    owner.passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1,
    });
    owner.failedLoginAttempts = 0;
    owner.lockedUntil = null;
    await owner.save();

    // Invalidate all existing admin sessions after password reset.
    await SessionModel.deleteMany({ adminUserId: owner._id }).exec();

    console.log('Owner password updated successfully. All previous sessions have been revoked.');
    console.log('You can now sign in at https://anubhab-nandi.pages.dev/admin/login');
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error('reset:owner-password failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
