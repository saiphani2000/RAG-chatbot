import type { Metadata } from "next";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function WidgetLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <style>{`
        html, body {
          background: transparent !important;
          margin: 0;
          padding: 0;
          overflow: hidden;
          height: 100%;
          min-height: 100%;
          width: 100%;
        }
      `}</style>
      <div className="h-full min-h-0 flex flex-col w-full">
        {children}
      </div>
    </>
  );
}
