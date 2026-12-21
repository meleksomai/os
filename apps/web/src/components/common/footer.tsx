import { useHydrated } from "@tanstack/react-router";
import { ThemeSwitcher } from "@workspace/ui/blocks/theme-switcher";
import { ContactForm } from "./contact-form";

interface FooterProps {
  /** The year the HTML was rendered, which for prerendered pages is the build. */
  renderedYear: number;
}

export default function Footer({ renderedYear }: FooterProps) {
  // Hydrate with the year already in the HTML, then show the current one, so a
  // page built last year is still right today.
  const isHydrated = useHydrated();
  const year = isHydrated ? new Date().getFullYear() : renderedYear;

  return (
    <footer className="border-border border-t py-12 sm:py-16">
      <ContactForm />
      <div className="flex flex-row items-start justify-between gap-6 sm:gap-8 lg:items-center">
        <div className="space-y-2">
          <div className="text-muted-foreground text-sm">
            © {year} Melek Somai. All rights reserved.
          </div>
          <div className="text-muted-foreground text-xs">
            Made with focus from New York.
          </div>
        </div>

        <div className="flex items-center gap-4">
          <ThemeSwitcher />
        </div>
      </div>
    </footer>
  );
}
