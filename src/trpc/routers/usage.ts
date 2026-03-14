import { router, protectedProcedure } from "../init";
import { getUsageStatus } from "@/lib/usage";

export const usageRouter = router({
  status: protectedProcedure.query(async ({ ctx }) => {
    return getUsageStatus(ctx.userId);
  }),
});
