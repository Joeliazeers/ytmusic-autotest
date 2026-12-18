import { test } from "node:test";
import assert from "node:assert/strict";
import { LIKE_LABEL, exactText } from "../../tests/pages/text.ts";

test("label Like cocok untuk kedua tampilan player bar, bukan Dislike", () => {
  for (const s of ["Like", "like this video along with 237,906 other people"]) assert.match(s, LIKE_LABEL, s);
  for (const s of ["Dislike", "Dislike this video", "Liked music"]) assert.doesNotMatch(s, LIKE_LABEL, s);
});

test("exactText mencocokkan judul utuh tanpa peduli huruf besar/kecil", () => {
  const re = exactText("Liked music");
  assert.match("Liked Music", re);
  assert.match("  liked music ", re);
  assert.doesNotMatch("Liked music 2", re);
  assert.match("Autotest run-3 (x)", exactText("Autotest run-3 (x)"));
});
