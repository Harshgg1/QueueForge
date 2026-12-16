import type { Metadata } from "next";
import "@fontsource-variable/space-grotesk/index.css";
import "@fontsource-variable/dm-sans/index.css";
import "./globals.css";
import QueryProvider from "@/providers/QueryProviders";
import ToastProvider from "@/providers/ToastProvider";

export const metadata: Metadata = {
  title: "QueueForge — Distributed Job Processing",
  description: "Upload and process files efficiently.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <QueryProvider>
          <ToastProvider>{children}</ToastProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
