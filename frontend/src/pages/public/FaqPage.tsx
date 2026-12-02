import { Card } from "../../components/ui/Card";

const FAQS = [
  {
    q: "Who can vote in AI Smart Vote?",
    a: "Only registered, eligible institutional participants assigned to an open mock election by an administrator.",
  },
  {
    q: "What if my webcam cannot pass iris quality checks?",
    a: "The backend explicitly rejects low-quality captures rather than faking a pass. Contact your election administrator for authorized institutional assistance.",
  },
  {
    q: "Are live vote counts visible while an election is open?",
    a: "No. Live standings are strictly prohibited to prevent influencing voters. Results appear only after election closure and authorized publication.",
  },
  {
    q: "Does the frontend store my candidate selection?",
    a: "No. Selections are held only in ephemeral React state during review and are never written to localStorage, analytics, or logs.",
  },
];

export function FaqPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-8">
      <h1 className="font-display text-4xl font-semibold text-dark-olive sm:text-5xl">
        Frequently Asked Questions
      </h1>
      <div className="space-y-4">
        {FAQS.map((item) => (
          <Card key={item.q} variant="default">
            <h2 className="font-heading text-base font-bold text-dark-olive">{item.q}</h2>
            <p className="mt-2 text-sm leading-relaxed text-dark-olive/75">{item.a}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
