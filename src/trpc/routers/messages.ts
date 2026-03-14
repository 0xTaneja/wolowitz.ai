import { z } from "zod/v4";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure } from "../init";
import { db } from "@/lib/db";
import { inngest } from "@/inngest/client";
import { consumeCredit } from "@/lib/usage";

export const messagesRouter = router({
  getMany: protectedProcedure
    .input(z.object({ projectId: z.string() }))
    .query(async ({ input, ctx }) => {
      await db.project.findFirstOrThrow({
        where: { id: input.projectId, userId: ctx.userId },
      });

      return db.message.findMany({
        where: { projectId: input.projectId },
        include: { fragment: true },
        orderBy: { createdAt: "asc" },
      });
    }),

  create: protectedProcedure
    .input(
      z.object({
        projectId: z.string(),
        content: z.string().min(1).max(10000),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await db.project.findFirstOrThrow({
        where: { id: input.projectId, userId: ctx.userId },
      });

      // Check usage limits
      const allowed = await consumeCredit(ctx.userId);
      if (!allowed) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Daily usage limit reached. Try again tomorrow.",
        });
      }

      const message = await db.message.create({
        data: {
          content: input.content,
          role: "USER",
          projectId: input.projectId,
        },
      });

      await inngest.send({
        name: "agent/run",
        data: {
          projectId: input.projectId,
          messageId: message.id,
          userId: ctx.userId,
        },
      });

      return message;
    }),
});
