import { narrate } from "./narrate";
import type { Step, Variable } from "./runtime";
export const previous = (s: Step, v: Variable) =>
  s.before.find(
    (b) => b.address === v.address && b.name === v.name && b.frame === v.frame,
  );
export function explain(s: Step, language = "English") {
  const changes = s.after
    .filter((v) => previous(s, v)?.value !== v.value)
    .map(
      (v) => v.name + " : " + (previous(s, v)?.value ?? "–") + " → " + v.value,
    )
    .join(", ");
  const index = language === "Urdu" ? 1 : language === "Roman Urdu" ? 2 : 0;
  const words = (en: string, ur: string, roman: string) =>
    [en, ur, roman][index];
  const action =
    s.condition === true
      ? words(
          "Condition is true. Enter the branch.",
          "شرط درست ہے۔ اندر جائیں۔",
          "Shart sahi hai. Andar jao.",
        )
      : s.condition === false
        ? words(
            "Condition is false. Skip this branch.",
            "شرط غلط ہے۔ یہ حصہ چھوڑ دیں۔",
            "Shart ghalat hai. Yeh hissa chor dein.",
          )
        : s.kind === "call"
          ? words("Enter function", "فنکشن شروع", "Function shuru")
          : s.kind === "return"
            ? words("Return", "واپس کریں", "Wapas karein")
            : changes
              ? words(
                  "Store the new values",
                  "نئی قدریں محفوظ کریں",
                  "Nayi values save karein",
                )
              : words("Execute", "چلائیں", "Chalayein");
  return [
    s.loops.length
      ? words("Loop test", "چکر", "Chakkar") + " " + s.loops.join(".")
      : "",
    narrate(s, language) ||
      [action, s.detail || changes || s.statement].join(" · "),
  ]
    .filter(Boolean)
    .join(" · ");
}
