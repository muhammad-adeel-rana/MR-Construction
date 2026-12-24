import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/inter/wght.css";
import "@fontsource/noto-naskh-arabic/arabic-400.css";
import "../style.css";
import "../inner.css";
import { NextIntlClientProvider } from "@/components/Intl";
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const ur = (await params).locale === "ur";
  return (
    <html lang={ur ? "ur" : "en"} dir={ur ? "rtl" : "ltr"}>
      {/* Browser extensions can add body classes before React hydrates. */}
      <body suppressHydrationWarning>
        <NextIntlClientProvider
          locale={ur ? "ur" : "en"}
          timeZone="Asia/Karachi"
          messages={{}}
        >
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
