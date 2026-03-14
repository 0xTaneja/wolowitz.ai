import { z } from "zod/v4";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure } from "../init";
import { db } from "@/lib/db";
import { inngest } from "@/inngest/client";
import { consumeCredit } from "@/lib/usage";

export const projectsRouter = router({
  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      return db.project.findFirstOrThrow({
        where: { id: input.id, userId: ctx.userId },
      });
    }),

  getMany: protectedProcedure.query(async ({ ctx }) => {
    return db.project.findMany({
      where: { userId: ctx.userId },
      orderBy: { updatedAt: "desc" },
    });
  }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(200),
        prompt: z.string().min(1).max(10000),
        chain: z
          .enum([
            "ETHEREUM",
            "BASE",
            "ARBITRUM",
            "POLYGON",
            "OPTIMISM",
            "SEPOLIA",
            "BASE_SEPOLIA",
            "ARBITRUM_SEPOLIA",
            "POLYGON_AMOY",
          ])
          .default("BASE_SEPOLIA"),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Check usage limits
      const allowed = await consumeCredit(ctx.userId);
      if (!allowed) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "Daily usage limit reached. Try again tomorrow.",
        });
      }

      const project = await db.project.create({
        data: {
          name: input.name,
          userId: ctx.userId,
          chain: input.chain,
          messages: {
            create: {
              content: input.prompt,
              role: "USER",
            },
          },
        },
        include: {
          messages: true,
        },
      });

      const firstMessage = project.messages[0];

      await inngest.send({
        name: "agent/run",
        data: {
          projectId: project.id,
          messageId: firstMessage.id,
          userId: ctx.userId,
        },
      });

      return project;
    }),
});
