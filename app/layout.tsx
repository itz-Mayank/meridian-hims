import "./globals.css";
export const metadata = {
  title: "Meridian · Hospital management",
  description:
    "Hospital operations and patient care workspace. Evaluation only.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
