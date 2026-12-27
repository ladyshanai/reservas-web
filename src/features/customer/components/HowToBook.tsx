import { CalendarCheck, TicketCheck, UserRoundPen } from 'lucide-react'

/** In the same order as the booking pages. */
const STEPS = [
  { icon: CalendarCheck, text: 'Elegí una fecha.' },
  { icon: UserRoundPen, text: 'Completá tus datos.' },
  { icon: TicketCheck, text: 'Guardá tu código de reserva.' },
] as const

export function HowToBook() {
  return (
    <section
      aria-labelledby="how-to-book"
      className="flex flex-col gap-4 border-t border-line pt-6 md:pt-8"
    >
      <h2 id="how-to-book" className="text-xl font-semibold tracking-tight">
        Cómo reservar
      </h2>
      <ol className="grid gap-3 md:grid-cols-3 md:gap-6">
        {STEPS.map(({ icon: Icon, text }, index) => (
          <li key={text} className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <Icon aria-hidden className="size-5" />
            </span>
            <span>
              <span className="font-semibold">{index + 1}.</span> {text}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
