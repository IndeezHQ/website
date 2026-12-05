/**
 * The background patterns, by name only.
 *
 * Client safe, unlike `patterns.ts`. The picker needs eighteen names; the
 * eighteen paths are 392KB and have no business in a browser bundle.
 *
 * Generated from src/data/profile-patterns.json. A test asserts the two
 * agree, because a key offered here and missing there would silently draw
 * nothing after somebody chose it.
 */

export const PATTERN_CHOICES: { key: string; label: string }[] = [
  { key: "polka-dots", label: "Polka Dots" },
  { key: "checkers", label: "Checkers" },
  { key: "brick", label: "Brick" },
  { key: "stripes", label: "Stripes" },
  { key: "stars", label: "Stars" },
  { key: "leopard", label: "Leopard" },
  { key: "leopard-fine", label: "Fine Leopard" },
  { key: "leopard-bold", label: "Bold Leopard" },
  { key: "leopard-dense", label: "Dense Leopard" },
  { key: "snow-leopard", label: "Snow Leopard" },
  { key: "jaguar", label: "Jaguar" },
  { key: "cheetah", label: "Cheetah" },
  { key: "wild-spots", label: "Wild Spots" },
  { key: "dalmatian", label: "Dalmatian" },
  { key: "giraffe", label: "Giraffe" },
  { key: "zebra", label: "Zebra" },
  { key: "tiger", label: "Tiger" },
  { key: "wild-stripes", label: "Wild Stripes" },
];
