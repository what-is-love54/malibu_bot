import { type Bot, GrammyError, HttpError } from "grammy";

/** Logs handler errors instead of crashing the process. */
export function registerErrorHandler(bot: Bot): void {
  bot.catch(({ ctx, error }) => {
    console.error(`[bot] error while handling update ${ctx.update.update_id}:`);

    if (error instanceof GrammyError) console.error("[telegram]", error.description);
    else if (error instanceof HttpError) console.error("[network]", error);
    else console.error(error);
  });
}
