"use client";
import { useParams } from "next/navigation";
export default function ErrorPage({ reset }: { reset: () => void }) {
  const ur = useParams().locale === "ur";
  return (
    <main className="wrap">
      <h1>{ur ? "درخواست مکمل نہیں ہوئی" : "Unable to complete request"}</h1>
      <p>{ur ? "تفصیلات دیکھیں۔" : "Check the details and try again."}</p>
      <button className="btn" onClick={reset}>
        {ur ? "دوبارہ کوشش" : "Retry"}
      </button>
    </main>
  );
}
