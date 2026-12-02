import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Navbar } from "../components/layout/Navbar";
import { Footer } from "../components/layout/Footer";
import { SmoothScrollProvider } from "../components/animations/SmoothScrollProvider";

export function PublicLayout() {
  const { t } = useTranslation();

  return (
    <SmoothScrollProvider>
      <div className="flex min-h-screen flex-col bg-ivory text-dark-olive">
        <a
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-terracotta-deep focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
          href="#main-content"
        >
          {t("accessibility.skipToContent")}
        </a>
        <Navbar />
        <main className="flex-1" id="main-content">
          <Outlet />
        </main>
        <Footer />
      </div>
    </SmoothScrollProvider>
  );
}
