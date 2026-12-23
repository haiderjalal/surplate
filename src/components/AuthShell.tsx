import { Reveal } from "./Reveal";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[70vh] max-w-5xl items-center gap-12 px-6 py-16 lg:grid-cols-2">
      <Reveal>
        <div className="surface-dusk noise relative hidden overflow-hidden rounded-[40px] p-12 text-cream lg:block">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-saffron">Surplate</p>
          <p className="mt-6 font-display text-5xl font-extrabold leading-[1.02] tracking-tight">Great food,<br />after hours.</p>
          <p className="mt-6 max-w-sm text-cream/75">Save on what restaurants would otherwise throw away. Every reservation keeps a meal out of the bin.</p>
          <div
            className="mt-12 h-40 w-40 animate-float rounded-full opacity-90 blur-[1px]"
            style={{ backgroundImage: "linear-gradient(135deg, #FF6A3D, #FFB547)" }}
          />
        </div>
      </Reveal>
      <Reveal delay={0.1}>
        <div className="card p-8 sm:p-10">
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </Reveal>
    </div>
  );
}
