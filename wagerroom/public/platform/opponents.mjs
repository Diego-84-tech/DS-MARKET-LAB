import { portrait } from "./portrait.mjs";
// A future photo provider supplies a vetted local asset key, never raw user HTML.
export function opponentArt(person) {
  const photo = person?.photoKey;
  const image =
    typeof photo === "string" && /^[a-z0-9_-]{1,80}$/.test(photo)
      ? '<img alt="" src="/images/opponents/' + photo + '.webp">'
      : portrait(person?.face);
  return '<span class="duelist">' + image + "</span>";
}
