import { Card } from "../../components/ui/Card";

export function AccessibilityPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-14 sm:px-8">
      <h1 className="font-display text-4xl font-semibold text-dark-olive">
        Accessibility Statement
      </h1>
      <Card className="space-y-4 text-sm leading-relaxed text-dark-olive/80" variant="default">
        <p>
          AI Smart Vote is designed to meet WCAG 2.2 AA standards across all
          public, voter, administrator, auditor, and research interfaces.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Full keyboard navigation with visible focus indicators and skip-to-content links.</li>
          <li>High-contrast terracotta, dark olive, and warm ivory color pairings.</li>
          <li>Status indicators combine icons and text rather than relying on color alone.</li>
          <li>Respects <code>prefers-reduced-motion</code> and disables decorative motion during biometric verification and ballot casting.</li>
          <li>Multilingual interface in English, Kannada (ಕನ್ನಡ), and Hindi (हिन्दी).</li>
        </ul>
      </Card>
    </div>
  );
}
