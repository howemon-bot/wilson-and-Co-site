import { useEffect, useState } from 'react';
import { useLang } from '../i18n';
import { Img } from './Img';
import { withItalics } from '../italics';

const STAY_MS = 6500;

export function Hero() {
  const { t, c } = useLang();
  const { hero, heroSlides } = c;
  const [current, setCurrent] = useState(0);
  const count = heroSlides.length;

  useEffect(() => {
    if (count < 2) return;
    const t = window.setTimeout(() => setCurrent((i) => (i + 1) % count), STAY_MS);
    return () => window.clearTimeout(t);
  }, [current, count]);

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-text">
        <h1 id="hero-title">{hero.heading}</h1>
        <div className="hero-intro">
          <p>{withItalics(hero.text)}</p>
          <a className="talk" href="#contact">
            {t.talk}
          </a>
        </div>
      </div>
      <div className="hero-media" aria-roledescription="carousel" aria-label={t.heroCarousel}>
        {heroSlides.map((s, i) => (
          <div
            key={i}
            className={i === current ? 'slide is-active' : 'slide'}
            aria-hidden={i !== current}
            aria-roledescription="slide"
          >
            <Img
              src={s.image}
              alt={s.alt}
              priority={i === 0}
              style={{ objectPosition: s.focus, transformOrigin: s.focus, ['--zoom' as string]: s.zoom }}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
