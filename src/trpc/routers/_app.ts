import { router } from "../init";
import { projectsRouter } from "./projects";
import { messagesRouter } from "./messages";
import { usageRouter } from "./usage";

export const appRouter = router({
  projects: projectsRouter,
  messages: messagesRouter,
  usage: usageRouter,
});

export type AppRouter = typeof appRouter;
