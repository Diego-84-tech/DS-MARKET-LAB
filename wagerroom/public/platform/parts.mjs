// Array position is the permanent item key. Append new styles, never renumber.
export const parts = {
  Head: ["Oval", "Round", "Square", "Heart", "Long"],
  Skin: ["Porcelain", "Sand", "Honey", "Chestnut", "Umber"],
  Eyes: ["Almond", "Round", "Narrow", "Upturned", "Wide", "Hooded"],
  Nose: ["Straight", "Broad", "Button", "Long", "Narrow", "Sculpted"],
  Lips: ["Soft", "Full", "Thin", "Smile", "Bow", "Wide smile"],
  Hair: [
    "Shaved",
    "Crop",
    "Long waves",
    "Fade",
    "Side sweep",
    "Coils",
    "Bob",
    "Top knot",
  ],
  Beard: ["None", "Stubble", "Goatee", "Mustache", "Full"],
  Color: ["Espresso", "Black", "Copper", "Gold", "Silver"],
};
export const price = (key, i) =>
  key === "Hair" && i > 2
    ? 2500
    : key === "Beard" && i > 1
      ? 1500
      : i >= 5
        ? 1000
        : 0;
export const basic = {
  Head: 0,
  Skin: 2,
  Eyes: 0,
  Nose: 0,
  Lips: 0,
  Hair: 1,
  Beard: 0,
  Color: 0,
};
