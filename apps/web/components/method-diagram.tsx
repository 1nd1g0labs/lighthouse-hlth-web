import {
  ACTORS,
  HELD,
  LABELS,
  LIMITS,
  PUBLISHED,
  STEPS,
  type Actor,
  type Branch,
  type Fact,
  type Step,
} from '@/lib/method-diagram';

// The method as a picture: three lanes (who acts), arrows between them (the
// sequence), forks on the Lighthouse lane (the decisions). Gold marks what
// carries on to the count. The words live in lib/method-diagram.ts.
//
// From the md breakpoint the figure is a six-column grid with no column gap,
// so the centre of each lane falls on a column line: 1/6, 3/6 and 5/6 of the
// width. A cell that spans two columns between those lines runs exactly from
// one lifeline to the next.

const LANES: Actor[] = ['state', 'lighthouse', 'office'];
const STEP_IN = ['', 'pl-3 md:pl-5', 'pl-6 md:pl-10', 'pl-9 md:pl-[3.75rem]'];
const LIFELINES = ['16.6667%', '50%', '83.3333%'];

function StepNumber({ n, onDark = false }: { n: number; onDark?: boolean }) {
  return (
    <span
      aria-hidden
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border font-display text-[15px] leading-none ${
        onDark ? 'border-bone/60 text-bone' : 'border-forest bg-bone text-forest'
      }`}
    >
      {n}
    </span>
  );
}

/** Who acts on whom, in words: shown on small screens, read aloud on all. */
function Actors({ step, onDark = false }: { step: Step; onDark?: boolean }) {
  const from = ACTORS[step.from].name;
  const to = ACTORS[step.to].name;
  return (
    <p
      className={`mb-2 font-mono text-[11px] uppercase tracking-[0.12em] md:sr-only ${
        onDark ? 'text-aspen-200' : 'text-neutral-600'
      }`}
    >
      {from}
      {step.from !== step.to && (
        <>
          <span aria-hidden> → </span>
          <span className="sr-only"> to </span>
          {to}
        </>
      )}
    </p>
  );
}

/** A line from one lifeline to the next: a dot where it starts, a head where it lands. */
function Arrow({ toLeft, dashed = false }: { toLeft: boolean; dashed?: boolean }) {
  return (
    <div
      aria-hidden
      className={`hidden items-center md:flex ${toLeft ? '-mr-[3.5px] flex-row-reverse' : '-ml-[3.5px]'}`}
    >
      <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-forest" />
      <span
        className={`h-0 flex-1 border-t ${dashed ? 'border-dashed border-forest/70' : 'border-forest'}`}
      />
      <svg
        width="9"
        height="10"
        viewBox="0 0 9 10"
        className={`shrink-0 text-forest ${toLeft ? 'rotate-180' : ''}`}
      >
        <path d="M0 0 9 5 0 10z" fill="currentColor" />
      </svg>
    </div>
  );
}

function Title({ step }: { step: Step }) {
  return (
    <h3 className="font-display text-h6 font-medium text-forest">
      <span className="sr-only">Step {step.n}: </span>
      {step.title}
    </h3>
  );
}

/** The forks of a step: a diamond, the question, what happens on a yes. */
function Branches({ branches }: { branches: Branch[] }) {
  return (
    <ul className="mt-4 space-y-2.5 text-left">
      {branches.map((branch) => (
        <li key={branch.when} className="flex gap-3 text-body-sm leading-snug">
          <span
            aria-hidden
            className={`mt-[5px] h-2 w-2 shrink-0 rotate-45 ${branch.exit ? 'bg-ember' : 'bg-aspen-600'}`}
          />
          <p>
            <span className="font-semibold text-forest">{branch.when}</span>{' '}
            <span className={branch.exit ? 'text-ember-700' : 'text-slate'}>{branch.then}</span>
          </p>
        </li>
      ))}
    </ul>
  );
}

/** A step two lanes share: its words sit between the lifelines, above the arrow. */
function Message({ step, column }: { step: Step; column: string }) {
  const toLeft = LANES.indexOf(step.to) < LANES.indexOf(step.from);
  return (
    <li
      className={`rounded-sm border border-line bg-paper p-5 md:rounded-none md:border-0 md:bg-transparent md:p-0 ${column}`}
    >
      <Actors step={step} />
      <div className="md:px-5 md:text-center">
        <div className="flex items-start gap-3 md:flex-col md:items-center md:gap-2">
          <StepNumber n={step.n} />
          <Title step={step} />
        </div>
        <p className="mt-2 text-body-sm leading-snug text-slate">{step.detail}</p>
      </div>
      <div className="md:mt-3">
        <Arrow toLeft={toLeft} />
      </div>
      {step.reply && (
        <div className="mt-3 md:mt-4">
          <p className="text-body-sm leading-snug text-neutral-600 md:px-5 md:pb-2 md:text-center">
            <span className="md:hidden">Back comes: </span>
            {step.reply}
          </p>
          <Arrow toLeft={!toLeft} dashed />
        </div>
      )}
      {step.branches && (
        <div className="md:px-5">
          <Branches branches={step.branches} />
        </div>
      )}
    </li>
  );
}

/** A step Lighthouse does on its own: a card that sits on its lifeline. */
function Own({ step, column, inset }: { step: Step; column: string; inset: string }) {
  return (
    <li className={column}>
      <div className={`relative rounded-sm border border-line bg-paper p-5 ${inset}`}>
        <Actors step={step} />
        <div className="flex items-start gap-3">
          <StepNumber n={step.n} />
          <div>
            <Title step={step} />
            <p className="mt-1.5 text-body-sm leading-snug text-slate">{step.detail}</p>
          </div>
        </div>
        {step.branches && <Branches branches={step.branches} />}
      </div>
    </li>
  );
}

/** The answers come back, and three questions in a row decide the figures. */
function Questions({ step }: { step: Step }) {
  return (
    <li className="md:col-span-4 md:col-start-2">
      <div className="rounded-sm border border-line bg-paper p-5 md:ml-[50%] md:rounded-none md:border-0 md:bg-transparent md:p-0">
        <Actors step={step} />
        <div className="md:px-5 md:text-center">
          <div className="flex items-start gap-3 md:flex-col md:items-center md:gap-2">
            <StepNumber n={step.n} />
            <Title step={step} />
          </div>
          <p className="mt-2 text-body-sm leading-snug text-slate">{step.detail}</p>
        </div>
        <div className="md:mt-3">
          <Arrow toLeft />
        </div>
      </div>

      <div className="relative mt-3 rounded-sm border border-line bg-paper p-5 md:mx-8 md:mt-6 md:p-6">
        <ol className="border-l-2 border-aspen">
          {(step.gates ?? []).map((gate, index) => (
            <li key={gate.question} className="relative pb-5 pl-6 last:pb-1">
              <span
                aria-hidden
                className="absolute -left-[7px] top-[5px] h-3 w-3 rounded-full border-2 border-aspen bg-paper"
              />
              <p className="font-display text-[17px] font-medium leading-snug text-forest">
                {gate.question}
              </p>
              <p className="mt-1 text-body-sm leading-snug text-slate">{gate.counts}</p>
              {index < (step.gates ?? []).length - 1 && (
                <p
                  aria-hidden
                  className="mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-aspen-800"
                >
                  {LABELS.yes} ↓
                </p>
              )}
            </li>
          ))}
        </ol>
        {step.aside && (
          <p className="mt-4 border-t border-line pt-3 text-body-sm leading-snug text-neutral-600">
            {step.aside}
          </p>
        )}
      </div>
    </li>
  );
}

/** What comes out: four lines, each counted from the one above it. */
function Published({ step }: { step: Step }) {
  return (
    <li className="relative rounded-sm border-t-4 border-aspen bg-forest p-6 text-bone md:col-span-6 md:p-8">
      <Actors step={step} onDark />
      <div className="flex items-start gap-3">
        <StepNumber n={step.n} onDark />
        <div>
          <h3 className="font-display text-h5 font-medium text-white">
            <span className="sr-only">Step {step.n}: </span>
            {step.title}
          </h3>
          <p className="mt-1.5 max-w-xl text-body-sm leading-snug text-bone">{step.detail}</p>
        </div>
      </div>

      <p className="mt-7 font-mono text-[11px] uppercase tracking-[0.12em] text-aspen-200">
        {PUBLISHED.title}
      </p>
      <ol className="mt-3 space-y-2">
        {PUBLISHED.lines.map((line, index) => (
          <li
            key={line}
            className={`flex items-baseline gap-2 font-display text-[17px] leading-snug text-white md:text-h6 ${STEP_IN[index] ?? ''}`}
          >
            {index > 0 && (
              <span className="shrink-0 font-body text-[13px] text-aspen-200">
                <span aria-hidden>↳ </span>
                {LABELS.ofThose}
              </span>
            )}
            <span>{line}</span>
          </li>
        ))}
      </ol>
      <p className="mt-6 max-w-xl text-body-sm leading-snug text-bone">{PUBLISHED.rule}</p>
      <p className="mt-1.5 max-w-xl text-body-sm leading-snug text-bone">{PUBLISHED.range}</p>
    </li>
  );
}

function Facts({ title, facts }: { title: string; facts: Fact[] }) {
  return (
    <div>
      <h3 className="border-t border-forest pt-3 font-display text-h6 font-medium text-forest">
        {title}
      </h3>
      <ul className="mt-3 space-y-1.5 text-body-sm leading-snug text-slate">
        {facts.map((fact) => (
          <li key={fact.text}>{fact.text}</li>
        ))}
      </ul>
    </div>
  );
}

function StepRow({ step }: { step: Step }) {
  if (step.gates) return <Questions step={step} />;
  if (step.n === STEPS.length) return <Published step={step} />;
  if (step.from === step.to) {
    // Short notes sit on the Lighthouse lifeline; steps with forks need the room of two lanes.
    return step.branches ? (
      <Own step={step} column="md:col-span-4 md:col-start-2" inset="md:mx-8 md:p-6" />
    ) : (
      <Own step={step} column="md:col-span-4 md:col-start-2" inset="md:mx-auto md:max-w-sm" />
    );
  }
  // A message sits in the two columns between its lanes.
  const left = Math.min(LANES.indexOf(step.from), LANES.indexOf(step.to));
  return <Message step={step} column={left === 0 ? 'md:col-span-2 md:col-start-2' : 'md:col-span-2 md:col-start-4'} />;
}

export function MethodDiagram({ className = '' }: { className?: string }) {
  return (
    <figure id="how-it-works" aria-label={LABELS.caption} className={`scroll-mt-24 ${className}`}>
      {/* Who is involved. On small screens each step names its own actors. */}
      <div aria-hidden className="hidden md:grid md:grid-cols-3">
        {LANES.map((lane) => (
          <div key={lane} className="px-3 text-center">
            <p className="font-display text-h6 font-medium text-forest">{ACTORS[lane].name}</p>
            <p className="mt-0.5 text-[13px] leading-snug text-neutral-600">{ACTORS[lane].role}</p>
          </div>
        ))}
      </div>

      <div className="relative md:mt-3">
        {LIFELINES.map((left) => (
          <span
            key={left}
            aria-hidden
            className="absolute inset-y-0 hidden border-l border-dashed border-stone/60 md:block"
            style={{ left }}
          />
        ))}
        <span
          aria-hidden
          className="absolute inset-y-0 left-[34px] border-l border-stone/60 md:hidden"
        />
        <ol className="relative space-y-4 md:grid md:grid-cols-6 md:gap-y-9 md:space-y-0 md:pt-8">
          {STEPS.map((step) => (
            <StepRow key={step.n} step={step} />
          ))}
        </ol>
      </div>

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <Facts title={LABELS.held} facts={HELD} />
        <Facts title={LABELS.limits} facts={LIMITS} />
      </div>

      <figcaption className="mt-6 text-[13px] leading-snug text-neutral-600">
        {LABELS.caption} Lighthouse HLTH.
      </figcaption>
    </figure>
  );
}
