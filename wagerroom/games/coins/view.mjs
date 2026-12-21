export function result(r, { popup, summary }) {
  popup("Result", "<b>" + r.flips.join("　") + "</b>" + summary);
}
