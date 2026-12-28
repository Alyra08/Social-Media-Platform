import type { Metadata, Viewport } from "next";
import { Anton, Cormorant_Garamond, Montserrat, Mrs_Saint_Delafield, Nunito_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500", "600"], style: ["normal", "italic"], variable: "--font-cormorant" });
const nunito = Nunito_Sans({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-nunito" });
const montserrat = Montserrat({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-montserrat" });
const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton" });
const delafield = Mrs_Saint_Delafield({ subsets: ["latin"], weight: "400", variable: "--font-delafield" });

export const metadata: Metadata = {
  title: "SBF Studio",
  description: "Simply Being Female editorial intelligence and social media studio.",
};

export const viewport: Viewport = { themeColor: "#FFFFFF" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" className={`${cormorant.variable} ${nunito.variable} ${anton.variable} ${montserrat.variable} ${delafield.variable}`}>
      <body>{children}</body>
    </html>
  );
}
