import type { Step } from "./runtime";
export function narrate(s: Step, lang: string) {
  const words = (en: string, ur: string, roman: string) =>
    lang === "Urdu" ? ur : lang === "Roman Urdu" ? roman : en;
  const detail = s.detail.trim();
  if (s.condition !== undefined) {
    const verdict = s.condition
      ? words("true", "درست", "sahi")
      : words("false", "غلط", "ghalat");
    const comparison = detail.match(/^(.+) (<=|>=|<|>|==|!=) (.+)$/);
    const names: Record<string, string> = {
      "<": "less than",
      ">": "greater than",
      "<=": "less than or equal to",
      ">=": "greater than or equal to",
      "==": "equal to",
      "!=": "different from",
    };
    const check =
      comparison && lang === "English"
        ? "Is " +
          comparison[1] +
          " " +
          names[comparison[2]] +
          " " +
          comparison[3] +
          "?"
        : detail || s.statement;
    const follow = s.condition
      ? words(
          "Continue into the body.",
          "اس حصے میں جائیں۔",
          "Is hissay mein jao.",
        )
      : words(
          "Skip this body.",
          "اس حصے کو چھوڑ دیں۔",
          "Is hissay ko chor dein.",
        );
    return check + " · " + verdict + " · " + follow;
  }
  const change = detail.match(
    /^(.+?) ([+*%\/-]) (.+?) = (.+?)\s+(\S+): (.+) → (.+)$/,
  );
  if (change) {
    const [, a, op, b, result, name, old, next] = change;
    const action: Record<string, string> = {
      "+": words("Add", "جمع کریں", "Jama karein"),
      "-": words("Subtract", "تفریق کریں", "Tafreeq karein"),
      "*": words("Multiply", "ضرب دیں", "Zarb dein"),
      "/": words("Divide", "تقسیم کریں", "Taqseem karein"),
      "%": words("Find the remainder", "باقی معلوم کریں", "Baqi maloom karein"),
    };
    return (
      words(
        name + " was " + old + ". ",
        name + " کی پچھلی قدر " + old + " تھی۔ ",
        name + " ki pehli value " + old + " thi. ",
      ) +
      action[op] +
      " · " +
      a +
      " " +
      op +
      " " +
      b +
      " = " +
      result +
      words(
        ". Store " + next + " in " + name + ".",
        "۔ " + name + " میں " + next + " محفوظ کریں۔",
        ". " + name + " mein " + next + " save karein.",
      )
    );
  }
  return "";
}
