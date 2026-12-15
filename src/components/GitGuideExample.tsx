import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { gitGuideExamples, type GitGuideExampleKey } from "@/lib/gitGuideExamples";
import examples from "@/lib/gitGuideExampleCopy.json";
import { getLocaleFromPathname } from "@/lib/localizedRoutes";

export default function GitGuideExample({
  pageKey,
  exerciseHref,
  exerciseLabel,
}: {
  pageKey: GitGuideExampleKey;
  exerciseHref: string;
  exerciseLabel: string;
}) {
  const { pathname } = useLocation();
  const copy = examples[getLocaleFromPathname(pathname)][pageKey];

  return (
    <section id="worked-example" aria-labelledby="worked-example-title" className="scroll-mt-24 rounded-2xl border border-border bg-card px-4 py-6 sm:p-8">
      <h2 id="worked-example-title" className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        {copy.title}
      </h2>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground">
        {copy.intro}
      </p>
      <ol className="mt-6 grid gap-6">
        {copy.steps.map((step, index) => (
          <li key={step.title} className="grid min-w-0 items-start gap-3 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:gap-6">
            <div className="min-w-0">
              <h3 className="text-base font-semibold">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {step.body}
              </p>
            </div>
            <pre className="min-w-0 whitespace-pre-wrap break-words rounded-lg bg-sheet-dark p-4 text-sm leading-relaxed text-slate-100"><code>{gitGuideExamples[pageKey][index]?.join("\n")}</code></pre>
          </li>
        ))}
      </ol>
      <Button asChild variant="brand" className="mt-6 h-auto min-h-11 whitespace-normal py-2">
        <Link to={exerciseHref}>{exerciseLabel}</Link>
      </Button>
    </section>
  );
}
