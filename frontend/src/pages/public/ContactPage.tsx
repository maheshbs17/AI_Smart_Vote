import { useState, type FormEvent } from "react";
import { Card } from "../../components/ui/Card";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { useUiStore } from "../../stores/uiStore";

export function ContactPage() {
  const addToast = useUiStore((s) => s.addToast);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    addToast({
      title: "Inquiry recorded locally",
      description: "For formal academic inquiries, reach out to your institution's election coordinator.",
      variant: "info",
    });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-14 sm:px-8">
      <div>
        <h1 className="font-display text-4xl font-semibold text-dark-olive sm:text-5xl">
          Contact Us
        </h1>
        <p className="mt-3 text-base text-dark-olive/75">
          Questions regarding the AI Smart Vote academic prototype, accessibility
          accommodations, or research protocols.
        </p>
      </div>

      <Card variant="default">
        {submitted ? (
          <div className="space-y-3 py-4">
            <h2 className="font-heading text-xl font-bold text-olive-deep">
              Thank you for your message
            </h2>
            <p className="text-sm text-dark-olive/75">
              Please coordinate directly with your institutional mock-election
              administrator for live account or verification support.
            </p>
            <Button onClick={() => setSubmitted(false)} variant="outline">
              Send another inquiry
            </Button>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={onSubmit}>
            <Input
              label="Full name"
              onChange={(e) => setName(e.target.value)}
              required
              value={name}
            />
            <Input
              label="Institutional email"
              onChange={(e) => setEmail(e.target.value)}
              required
              type="email"
              value={email}
            />
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-dark-olive" htmlFor="contact-msg">
                Message
              </label>
              <textarea
                className="w-full rounded-xl border border-soft-border bg-white p-3 text-sm text-dark-olive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta-deep"
                id="contact-msg"
                onChange={(e) => setMessage(e.target.value)}
                required
                rows={4}
                value={message}
              />
            </div>
            <Button type="submit" variant="primary">
              Submit Inquiry
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
