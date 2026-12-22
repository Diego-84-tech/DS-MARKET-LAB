import duels from "./duels.mjs";
import flip from "./flip.mjs";
import profiles from "./profiles.mjs";
import markets from "./markets.mjs";
import contests from "./contests.mjs";
import polls from "./polls.mjs";
export function platform(modules) {
  const commands = new Map(),
    ids = new Set();
  for (const module of modules) {
    if (ids.has(module.id))
      throw Error("Duplicate platform module " + module.id);
    ids.add(module.id);
    for (const [key, handler] of Object.entries(module.actions)) {
      if (commands.has(key)) throw Error("Duplicate command " + key);
      commands.set(key, handler);
    }
  }
  return {
    tick(db, now) {
      for (const m of modules) m.tick?.({ db, now });
    },
    dispatch(ctx) {
      const handler = commands.get(ctx.req.action);
      if (!handler) return false;
      handler(ctx);
      return true;
    },
    holds(ctx) {
      return modules.flatMap((m) => m.holds?.(ctx) ?? []);
    },
    read(ctx) {
      return Object.fromEntries(modules.map((m) => [m.id, m.read(ctx)]));
    },
  };
}
export default platform([markets, contests, polls, profiles, flip, duels]);
