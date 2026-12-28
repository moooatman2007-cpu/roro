import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowLeft, Gift, Heart, LockKeyhole, Sparkles, Stethoscope } from "lucide-react";
import { resolveGiftDestination } from "@/lib/gift-access";
import { withFreshBirthdayEntry } from "@/lib/birthday-entry";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "بوابة هدية رُقيّة ❤️" },
      { name: "description", content: "باب واحد يفتح عالمين معمولين مخصوص لرُقيّة." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: GiftAccessGate,
});

function GiftAccessGate() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (opening) return;

    const destination = resolveGiftDestination(code);
    if (!destination) {
      setError("الكود مش صحيح. راجعيه وجربي تاني.");
      return;
    }

    setError("");
    setOpening(true);
    window.location.assign(withFreshBirthdayEntry(destination));
  };

  return (
    <main className="access-gate" dir="rtl">
      <div className="access-orb access-orb-one" aria-hidden="true" />
      <div className="access-orb access-orb-two" aria-hidden="true" />
      <div className="access-spark access-spark-one" aria-hidden="true">✦</div>
      <div className="access-spark access-spark-two" aria-hidden="true">✧</div>

      <section className="access-gate-card" aria-labelledby="access-title">
        <div className="access-mark" aria-hidden="true">
          <Heart size={27} strokeWidth={1.5} />
          <span className="access-mark-spark"><Sparkles size={13} /></span>
        </div>

        <p className="access-eyebrow">A LITTLE WORLD, MADE FOR YOU</p>
        <h1 id="access-title" className="access-title">أهلًا بيكي يا رُقيّة</h1>
        <p className="access-subtitle">
          جهزتلك هديتين في مكان واحد…
          <br />
          وكل كود هيفتحلك حكاية مختلفة.
        </p>

        <div className="access-divider" aria-hidden="true"><span>✦</span></div>

        <form className="access-form" onSubmit={handleSubmit} noValidate>
          <label htmlFor="gift-access-code" className="access-label">
            <LockKeyhole size={15} />
            اكتبي كود الدخول
          </label>
          <input
            id="gift-access-code"
            name="gift-access-code"
            type="password"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={16}
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
              if (error) setError("");
            }}
            placeholder="••••••••"
            className="access-input"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "gift-access-error" : "gift-access-hint"}
          />
          {error ? (
            <p id="gift-access-error" className="access-error" role="alert">{error}</p>
          ) : (
            <p id="gift-access-hint" className="access-hint">الكود اللي معاكي هيوصلك للمفاجأة المخصصة ليكي.</p>
          )}
          <button className="access-submit" type="submit" disabled={!code.trim() || opening}>
            <span>{opening ? "بنفتحلك عالمك…" : "افتحي هديتك"}</span>
            <ArrowLeft size={18} />
          </button>
        </form>

        <div className="access-destinations" aria-label="الهديتان">
          <div className="access-destination">
            <span className="access-destination-icon"><Stethoscope size={17} /></span>
            <span>عالم العيادة</span>
          </div>
          <div className="access-destination">
            <span className="access-destination-icon"><Gift size={17} /></span>
            <span>حكاية عيد ميلادك</span>
          </div>
        </div>
      </section>

      <p className="access-footer">اتعملت بحب… وكل تفصيلة فيها ليكي ❤️</p>
    </main>
  );
}

