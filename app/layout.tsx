import type { Metadata } from "next";
import { headers } from "next/headers";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/be-vietnam-pro/800.css";
import "@fontsource/be-vietnam-pro/900.css";
import "@fontsource/lora/500.css";
import "@fontsource/lora/600.css";
import "@fontsource/lora/700.css";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:3000";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  const baseUrl = `${protocol}://${host}`;

  return {
    metadataBase: new URL(baseUrl),
    title: "GrantPilot AI | Policy & Grant Navigator",
    description:
      "Trợ lý giúp doanh nghiệp tìm chính sách phù hợp, kiểm tra điều kiện và chuẩn bị checklist hồ sơ có nguồn dẫn.",
    openGraph: {
      title: "GrantPilot AI",
      description: "Tìm đúng chính sách. Chuẩn bị đúng hồ sơ.",
      type: "website",
      locale: "vi_VN",
      images: [
        {
          url: `${baseUrl}/og.png`,
          width: 1536,
          height: 1024,
          alt: "GrantPilot AI — Policy & Grant Navigator",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "GrantPilot AI",
      description: "Tìm đúng chính sách. Chuẩn bị đúng hồ sơ.",
      images: [`${baseUrl}/og.png`],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
