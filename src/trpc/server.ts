import "server-only";
import { createTRPCContext } from "./init";
import { appRouter } from "./routers/_app";

export const api = async () => {
  const ctx = await createTRPCContext();
  return appRouter.createCaller(ctx);
};
