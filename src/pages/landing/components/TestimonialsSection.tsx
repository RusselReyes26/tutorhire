import { TESTIMONIALS } from '../landingData'

export function TestimonialsSection() {
  const doubled = [...TESTIMONIALS, ...TESTIMONIALS]

  return (
    <section id="landing-testimonials" className="landing-section" data-aos="fade-up" aria-labelledby="testimonials-heading">
      <p className="landing-section__label">
        <i className="fa-solid fa-quote-left" aria-hidden="true" />
        Social Proof
      </p>
      <h2 id="testimonials-heading" className="landing-section__title landing-display">
        Loved By Learners Everywhere
      </h2>

      <div className="landing-testimonials">
        <div className="landing-testimonials__viewport">
          <div className="landing-testimonials__track">
            {doubled.map((t, i) => (
              <article key={`${t.name}-${i}`} className="landing-testimonial landing-glass">
                <div className="landing-testimonial__header">
                  <div className="landing-testimonial__avatar">{t.avatar}</div>
                  <div>
                    <p className="landing-testimonial__name">{t.name}</p>
                    <p className="landing-testimonial__role">{t.role}</p>
                  </div>
                </div>
                <div className="landing-testimonial__stars" aria-label={`${t.rating} out of 5 stars`}>
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <i key={j} className="fa-solid fa-star" aria-hidden="true" />
                  ))}
                </div>
                <p className="landing-testimonial__text">&ldquo;{t.text}&rdquo;</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
