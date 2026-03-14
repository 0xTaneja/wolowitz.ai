import { db } from "./db";

// Free tier: 10 agent runs per day
const DAILY_LIMIT = parseInt(process.env.DAILY_AGENT_LIMIT || "10", 10);

function getDailyKey(userId: string): string {
  const date = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
  return `user:${userId}:daily:${date}`;
}

function getEndOfDay(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)
  );
}

/**
 * Get current usage status for a user.
 */
export async function getUsageStatus(userId: string) {
  const key = getDailyKey(userId);
  const record = await db.usage.findUnique({ where: { key } });
  const used = record?.points ?? 0;
  const remaining = Math.max(0, DAILY_LIMIT - used);
  return {
    used,
    limit: DAILY_LIMIT,
    remaining,
    resetsAt: getEndOfDay(),
  };
}

/**
 * Try to consume one credit. Returns true if allowed, false if limit reached.
 */
export async function consumeCredit(userId: string): Promise<boolean> {
  const key = getDailyKey(userId);
  const expire = getEndOfDay();

  const record = await db.usage.upsert({
    where: { key },
    create: { key, points: 1, expire },
    update: { points: { increment: 1 } },
  });

  // If after increment we exceed the limit, roll back
  if (record.points > DAILY_LIMIT) {
    await db.usage.update({
      where: { key },
      data: { points: { decrement: 1 } },
    });
    return false;
  }

  return true;
}
