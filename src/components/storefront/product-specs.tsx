const ABOUT_POINTS = [
  "Material: 100% polycarbonate",
  "Slim form and lightweight design",
  "Available with a glossy or matte finish",
  "Clear, open ports for connectivity",
  "Supports wireless charging",
];

const KEY_FEATURES = [
  {
    label: "3D Wrap",
    text: "Full ink density wrap and image transfer.",
  },
  {
    label: "UV protected",
    text: "Excellent resistance to outdoor weathering, long-term optical quality.",
  },
  {
    label: "Durability",
    text: "Made of extremely strong, durable and impact resistant polycarbonate material.",
  },
  {
    label: "Vibrant colors",
    text: "The latest printing techniques provide bright and crisp colors matching your craziest designs.",
  },
  {
    label: "Age restrictions",
    text: "For adults.",
  },
  {
    label: "Country of origin",
    text: "Made in the Republic of Korea.",
  },
  {
    label: "Other compliance information",
    text: "Meets the lead, cadmium, mercury and Hexavalent Chromium level requirements. RoHS, REACH, Intertek Certified.",
  },
  {
    label: "Handling",
    text: "Keep away from liquids containing high alcohol levels, as designs on the phone case may rub off. Keep away from direct sunlight to prevent yellowing. Avoid direct contact with hand creams and sun creams. Keep out of excessive heat.",
  },
];

/**
 * The shell specification shared by every case in the collection. Kept as copy
 * rather than product fields because it comes from the print provider and does
 * not vary per design.
 */
export function ProductSpecs() {
  return (
    <section
      aria-labelledby="product-about"
      className="mt-16 border-t border-line pt-12 sm:mt-20"
    >
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <h2 id="product-about" className="text-eyebrow text-muted-foreground">
            About
          </h2>

          <ul className="mt-5 list-disc space-y-2.5 pl-5 text-[0.9375rem] leading-relaxed text-ink marker:text-stone">
            {ABOUT_POINTS.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>

          <p className="mt-6 max-w-lg text-pretty text-[0.9375rem] leading-relaxed text-muted-foreground">
            These premium quality phone cases are made with durable plastic and
            maintain a slim, elegant look, all while keeping your device safe
            from scratches. Decorate them with your artwork in pristine, vibrant
            definition on a glossy or matte finish. They also support wireless
            charging for standard connectivity.
          </p>
        </div>

        <div className="lg:col-span-7">
          <h2
            id="product-features"
            className="text-eyebrow text-muted-foreground"
          >
            Key features
          </h2>

          <dl className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {KEY_FEATURES.map((feature) => (
              <div key={feature.label}>
                <dt className="text-sm font-medium text-ink">{feature.label}</dt>
                <dd className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
                  {feature.text}
                </dd>
              </div>
            ))}
          </dl>

          <h2
            id="product-care"
            className="text-eyebrow mt-10 text-muted-foreground"
          >
            Care instructions
          </h2>
          <p className="mt-3 max-w-xl text-[0.9375rem] leading-relaxed text-muted-foreground">
            Clean with a soft damp cotton or microfiber cloth (add a drop of dish
            soap if needed).
          </p>
        </div>
      </div>
    </section>
  );
}
