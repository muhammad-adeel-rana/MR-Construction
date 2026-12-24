"use client";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { useFormatter } from "next-intl";
import { submit } from "@/server/actions";
import { estimate, type Pricing } from "@/logic";
const fields = [
  [
    ["name", "Full name", "پورا نام"],
    ["email", "Email", "ای میل", "email"],
    ["phone", "Phone number", "فون", "tel"],
    ["method", "Preferred contact", "رابطے کا طریقہ", "Phone|Email|WhatsApp"],
  ],
  [
    ["subject", "Service", "خدمت"],
    ["type", "Project type", "منصوبے کی قسم"],
    ["location", "Project location", "مقام"],
    ["plot", "Plot size & unit", "پلاٹ کا رقبہ اور اکائی"],
    ["area", "Covered area (ft²)", "تعمیر شدہ رقبہ", "number"],
    ["floors", "Floors", "منزلیں", "number"],
  ],
  [
    ["budget", "Budget range (PKR)", "بجٹ"],
    ["start", "Expected start", "متوقع آغاز", "date"],
    ["message", "Project description", "منصوبے کی تفصیل", "textarea"],
    ["extra", "Additional requirements", "اضافی ضروریات", "textarea"],
    ["file", "Supporting image · JPG, PNG, WebP ≤ 3 MB", "تصویر", "file"],
  ],
];
const optional = ["area", "floors", "start", "extra", "file"];
export function Inquiry({
  kind,
  ur,
  services = [],
  summary = "",
}: {
  kind: string;
  ur: boolean;
  services?: string[];
  summary?: string;
}) {
  const t = (a: string, b: string) => (ur ? b : a);
  const [step, next] = useState(0),
    [status, set] = useState(""),
    [secret, token] = useState("");
  const { register, getValues } = useForm<Record<string, string>>();
  const [filename, setFile] = useState("");
  useEffect(() => {
    if (kind === "login" && location.hash) {
      const key = location.hash.slice(1);
      queueMicrotask(() => token(key));
      history.replaceState(null, "", location.pathname);
    }
  }, [kind]);
  const login = kind === "login",
    quote = kind === "quote";
  const groups = quote
    ? [...fields, []]
    : login
      ? [secret ? [] : [fields[0][1]]]
      : [
          [
            ...fields[0].slice(0, 3),
            ["subject", "Subject", "موضوع"],
            ["message", "Message", "پیغام", "textarea"],
          ],
        ];
  const last = step === groups.length - 1;
  if (status === "sent")
    return (
      <p role="status">
        {t(
          "If your account is active, check your email for a one-time sign-in link.",
          "فعال اکاؤنٹ کے لیے ای میل دیکھیں۔",
        )}
      </p>
    );
  if (status.length > 8)
    return (
      <p role="status">
        {t(
          "Request received. This is not a contract. Your reference is",
          "درخواست موصول ہوئی۔ یہ معاہدہ نہیں ہے۔ حوالہ نمبر",
        )}{" "}
        <b>{status}</b>
      </p>
    );
  return (
    <form
      method="post"
      onChange={(e) => {
        const input = e.target;
        if (input instanceof HTMLInputElement && input.type === "file")
          setFile(input.files?.[0]?.name || "");
      }}
      className="panel"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!last) {
          next(step + 1);
          return;
        }
        const data = new FormData(e.currentTarget);
        set("busy");
        try {
          set(await submit(data));
        } catch {
          set("error");
        }
      }}
    >
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="locale" value={ur ? "ur" : "en"} />
      <input type="hidden" name="secret" value={secret} />
      <input type="hidden" name="estimate" value={summary} />
      <input name="website" hidden autoComplete="off" />
      {quote && (
        <h3>
          <progress aria-label={t("Step", "مرحلہ")} value={step + 1} max={4} />
          {step + 1} / 4 ·{" "}
          {t(
            [
              "Contact information",
              "Project information",
              "Requirements",
              "Review",
            ][step],
            ["رابطہ", "منصوبہ", "ضروریات", "جائزہ"][step],
          )}
        </h3>
      )}
      {login && !secret && (
        <p>
          {t(
            "Enter your invited email to request a secure sign-in link.",
            "محفوظ لنک کے لیے رجسٹرڈ ای میل لکھیں۔",
          )}
        </p>
      )}
      {groups.map((group, i) => (
        <fieldset key={i} hidden={i !== step}>
          {group.map(([key, en, urdu, type]) => {
            const props = {
              ...register(key),
              required: i === step && !optional.includes(key),
            };
            return (
              <label key={key}>
                {t(en, urdu)}
                {optional.includes(key) ? t(" (optional)", " (اختیاری)") : ""}
                {(key === "subject" && quote) || type?.includes("|") ? (
                  <select {...props}>
                    {(key === "subject" ? services : type.split("|")).map(
                      (x) => (
                        <option key={x}>{x}</option>
                      ),
                    )}
                  </select>
                ) : type === "textarea" ? (
                  <textarea minLength={key === "message" ? 3 : 0} {...props} />
                ) : (
                  <input
                    type={type || "text"}
                    min={1}
                    pattern={key === "phone" ? "[+]?[0-9 ]{7,23}" : undefined}
                    accept={
                      type === "file"
                        ? "image/png,image/jpeg,image/webp"
                        : undefined
                    }
                    {...props}
                  />
                )}
              </label>
            );
          })}
        </fieldset>
      ))}
      {quote &&
        last &&
        fields.flat().map(([key, en, b]) => (
          <div key={key}>
            {t(en, b)} — {key === "file" ? filename : getValues(key)}
          </div>
        ))}
      {summary && <p>{summary}</p>}
      {last && !login && (
        <label>
          <input required type="checkbox" name="consent" />{" "}
          {t("I agree to the", "میں متفق ہوں")}{" "}
          <a
            href={ur ? "/ur/privacy-policy" : "/en/privacy-policy"}
            target="_blank"
          >
            {t("Privacy Policy", "رازداری کی پالیسی")}
          </a>
        </label>
      )}
      {status && status !== "busy" && (
        <p role="alert">
          {status === "limit"
            ? t("Please retry in ten minutes.", "دس منٹ بعد کوشش کریں۔")
            : status === "file"
              ? t("Check image format and size.", "تصویر کا حجم دیکھیں۔")
              : t(
                  "Check the details or request a fresh link.",
                  "تفصیل دیکھیں یا نیا لنک لیں۔",
                )}
        </p>
      )}
      <div className="actions">
        {step > 0 && (
          <button type="button" onClick={() => next(step - 1)}>
            {t("Back", "واپس")}
          </button>
        )}
        <button className="btn" disabled={status === "busy"}>
          {status === "busy"
            ? "…"
            : login
              ? secret
                ? t("Sign in", "داخل ہوں")
                : t("Request sign-in link", "لنک لیں")
              : last
                ? t("Submit request", "درخواست بھیجیں")
                : t("Continue", "آگے")}
        </button>
      </div>
    </form>
  );
}
export type Rate = Pricing & {
  id: string;
  label: string;
  assumptions: string;
  effective: string;
};
export function Calculator({
  rates,
  ur,
  services,
}: {
  rates: Rate[];
  ur: boolean;
  services: string[];
}) {
  const t = (a: string, b: string) => (ur ? b : a);
  const format = useFormatter();
  const money = (x: string) =>
    format.number(Number(x), { style: "currency", currency: "PKR" });
  const [summary, set] = useState("");
  const [index, pick] = useState(0);
  const r = rates[index];
  return (
    <>
      <form
        className="panel"
        onChange={() => set("")}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const a = Number(f.get("area"));
          const result = estimate(
            r,
            a,
            Number(f.get("plot")),
            String(f.get("unit")),
            f.has("design"),
            f.has("interior"),
          );
          set(
            [
              r.label,
              r.effective,
              r.assumptions,
              f.get("location"),
              f.get("type"),
              f.get("floors") + " " + t("floors", "منزلیں"),
              t("Plot", "پلاٹ") + " " + result.plotFeet + " ft²",
              t("Covered", "تعمیر") + " " + a + " ft²",
              t("Base", "بنیاد") + " " + result.base.map(money).join(" – "),
              t("Extras", "اضافی") + " " + money(result.extras),
              t("Contingency", "احتیاطی رقم") + " " + r.contingency + "%",
              t("Estimate", "تخمینہ") +
                " " +
                result.total.map(money).join(" – "),
              r.id,
            ].join(" · "),
          );
        }}
      >
        <label>
          {t("Scope, material & finish", "کام، مواد اور معیار")}
          <select onChange={(e) => pick(+e.target.value)}>
            {rates.map((x, i) => (
              <option value={i} key={x.id}>
                {x.label}
              </option>
            ))}
          </select>
        </label>
        <p>
          {r.assumptions} · 1 marla = {r.marla} ft² · 1 kanal = 20 marla
        </p>
        <label>
          {t("Construction type", "تعمیر کی قسم")}
          <input name="type" required />
        </label>
        <label>
          {t("Location", "مقام")}
          <input name="location" required />
        </label>
        <label>
          {t("Plot size", "پلاٹ کا رقبہ")}
          <input
            type="number"
            step=".01"
            min=".01"
            max="10000000"
            name="plot"
            required
          />
        </label>
        <label>
          {t("Unit", "اکائی")}
          <select name="unit">
            {["ft²", "yd²", "marla", "kanal"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          {t("Floors", "منزلیں")}
          <input name="floors" type="number" required min="1" />
        </label>
        <label>
          {t(
            "Total covered area across all floors (ft²)",
            "تمام منزلوں کا کل تعمیر شدہ رقبہ",
          )}
          <input type="number" name="area" min="1" max="10000000" required />
        </label>
        <label>
          <input name="design" type="checkbox" />{" "}
          {t("Architecture", "فن تعمیر")} · PKR {r.design}/ft²
        </label>
        <label>
          <input name="interior" type="checkbox" />{" "}
          {t("Interior design", "اندرونی ڈیزائن")} · PKR {r.interior}/ft²
        </label>
        <button className="btn">
          {t("Calculate estimate", "تخمینہ لگائیں")}
        </button>
      </form>
      <p>
        {t(
          "This estimate is preliminary and does not constitute a formal quotation. Actual construction costs depend on site conditions, approved designs, specifications, material prices, and project requirements.",
          "یہ صرف ابتدائی تخمینہ ہے۔ اصل قیمت مقام، ڈیزائن، مواد اور ضروریات پر منحصر ہے۔",
        )}
      </p>
      {summary && (
        <>
          <p role="status">{summary}</p>
          <details>
            <summary>{t("Request a formal quotation", "کوٹیشن لیں")}</summary>
            <Inquiry
              kind="quote"
              ur={ur}
              summary={summary}
              services={services}
            />
          </details>
        </>
      )}
    </>
  );
}
