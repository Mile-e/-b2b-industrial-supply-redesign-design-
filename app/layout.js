import "./globals.css";
import { Navbar1 } from "@/components/navbar-01";
import { Footer13 } from "@/components/footer-13";

export const metadata = {
  title: "B2B Industrial Supply",
  description: "Industrial parts sourced fast, quoted without delay.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <Navbar1 />
        {children}
        <Footer13 />
      </body>
    </html>
  );
}
