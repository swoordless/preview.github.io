import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Mail, Package, Sparkles } from "lucide-react";

import { ContentPage } from "@/components/storefront/content-page";
import { siteConfig } from "@/lib/config/site";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Questions about a Foldren order, a device or a design? Talk to the studio.",
  alternates: { canonical: "/contact" },
};

const topics = [
  {
    icon: Package,
    title: "Order help",
    description: "Changes, delivery questions or a damaged case.",
    subject: "Order help",
    email: siteConfig.supportEmail,
  },
  {
    icon: Mail,
    title: "Product question",
    description: "Fit, materials or help choosing a design.",
    subject: "Product question",
    email: siteConfig.supportEmail,
  },
  {
    icon: Sparkles,
    title: "Press & partnerships",
    description: "Stockists, collaborations and studio enquiries.",
    subject: "Press and partnerships",
    email: siteConfig.businessEmail,
  },
] as const;

export default function ContactPage() {
  return (
    <ContentPage
      eyebrow="Contact"
      title="Talk to the studio."
      description="A small team reads every message. Tell us what you need and include your order number if you have one."
      aside={
        <>
          <p className="text-eyebrow text-muted-foreground">Direct</p>
          <a
            href={`mailto:${siteConfig.supportEmail}`}
            className="mt-3 inline-flex min-h-11 items-center text-sm font-medium text-ink no-underline transition-colors hover:text-brand"
          >
            {siteConfig.supportEmail}
          </a>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            We reply within one business day, Monday to Friday.
          </p>
          <div className="mt-5 border-t border-line pt-4">
            <Link
              href="/faq"
              className="focus-ring inline-flex min-h-11 items-center gap-1.5 rounded-sm text-xs font-medium text-ink no-underline"
            >
              Read the FAQ
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </>
      }
    >
      <h2>Choose a topic</h2>
      <p>
        Email is the fastest way to reach us. Pick the closest subject so your
        message reaches the right person.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {topics.map((topic) => {
          const Icon = topic.icon;
          return (
            <a
              key={topic.title}
              href={`mailto:${topic.email}?subject=${encodeURIComponent(topic.subject)}`}
              className="focus-ring group flex flex-col rounded-2xl border border-line bg-white p-4 no-underline transition-colors hover:border-ink/20 hover:bg-paper"
            >
              <Icon className="size-4 text-stone" strokeWidth={1.6} />
              <span className="mt-3 text-sm font-medium text-ink">
                {topic.title}
              </span>
              <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {topic.description}
              </span>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-ink">
                Email us
                <ArrowUpRight className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </a>
          );
        })}
      </div>

      <h2>Before you write</h2>
      <ul>
        <li>
          Include your order number for anything related to an existing order.
        </li>
        <li>
          Tell us your exact phone model — &ldquo;iPhone 16&rdquo; and
          &ldquo;iPhone 16 Pro&rdquo; are different cases.
        </li>
        <li>
          For a damaged case, attach a photo of the issue and the outer
          packaging.
        </li>
      </ul>

      <h2>Order tracking</h2>
      <p>
        Tracking links are sent as soon as a case leaves production. If you
        cannot find yours, email us with the order number and we will resend it.
        Every past order is also listed in your account.
      </p>
    </ContentPage>
  );
}
