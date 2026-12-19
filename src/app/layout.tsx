import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./style.css";
export const metadata = {
  metadataBase: new URL(
    process.env.SITE_URL ||
      "https://" +
        (process.env.VERCEL_PROJECT_PRODUCTION_URL || "localhost:3000"),
  ),
  title: "CodeTrace — See How Your Code Thinks.",
  description:
    "Step through C++ with a visual debugger, practice problems and interactive lessons.",
  icons: { icon: "/logo.svg" },
  manifest: "/manifest.json",
  openGraph: { images: ["/preview.png"] },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
