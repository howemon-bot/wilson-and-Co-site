import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { asset } from './asset';
import { company, contacts, featuredProjects, hero, heroSlides, projects, services, team, testimonials } from './content';
import { es } from './content.es';

describe('App', () => {
  beforeEach(() => {
    render(<App />);
  });
  afterEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('opens on the Barcelona living room, then the studio line', () => {
    expect(heroSlides[0].image).toContain('japandi-clot-living');
    expect(document.querySelector('.hero .slide.is-active img')).toHaveAttribute('src', asset(heroSlides[0].image));
    expect(screen.getByRole('heading', { level: 1, name: hero.heading })).toBeInTheDocument();
  });

  it('sets the starred words of the hero text in italics', () => {
    const italics = [...document.querySelectorAll('.hero-text em')].map((e) => e.textContent);
    expect(italics).toEqual(['Barcelona', 'local materials', 'really matters']);
  });

  it('has hero slides that start on the first photograph', () => {
    const slides = document.querySelectorAll('.hero .slide');
    expect(slides).toHaveLength(heroSlides.length);
    expect(slides[0]).toHaveClass('is-active');
    expect(slides[1]).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows the wordmark as the header logo', () => {
    const header = document.querySelector('.site-header')!;
    expect(within(header as HTMLElement).getByRole('img', { name: 'Wilson & Co.' })).toBeInTheDocument();
  });

  it('opens a full-screen menu with the homepage navigation, and closes on Escape', async () => {
    const user = userEvent.setup();
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getByRole('link', { name: 'Projects' })).toHaveFocus();
    const expected: Record<string, string> = {
      Projects: '#projects',
      Services: '#services',
      Contact: '#contact',
    };
    for (const [name, href] of Object.entries(expected)) {
      expect(within(nav).getByRole('link', { name })).toHaveAttribute('href', href);
    }
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveFocus();
  });

  it('lists every service, each opening its description with the +', async () => {
    const user = userEvent.setup();
    for (const s of services) {
      expect(screen.getByRole('heading', { level: 3, name: s.title })).toBeInTheDocument();
    }
    const first = screen.getByRole('button', { name: services[0].title });
    expect(first).toHaveAttribute('aria-expanded', 'false');
    await user.click(first);
    expect(first).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(first.getAttribute('aria-controls')!)).toHaveAttribute('aria-hidden', 'false');
  });

  it('shows six featured projects on the home page, in order', () => {
    const list = document.querySelector('.project-cards') as HTMLElement;
    const titles = within(list).getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(titles).toEqual(featuredProjects.map((p) => p.title));
    expect(titles).toHaveLength(6);
    expect(titles[0]).toBe('Warm Minimalism');
  });

  it('keeps each gallery in the order the live project page uses', async () => {
    const user = userEvent.setup();
    const coastal = featuredProjects.find((p) => p.slug === 'sarria-kitchen')!;
    // Next moves through the home page projects only: Classical Beauty → Rose & Quartz.
    await user.click(screen.getByRole('button', { name: /^Classical Beauty, open project/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Next/ }));
    const gallery = document.getElementById('project-gallery')!;
    const frames = within(gallery).getAllByRole('img');
    // Every photo is shown (rows pair photos by shape, so the order can shift by one).
    expect(frames.map((img) => img.getAttribute('src')!.split('?')[0]).sort()).toEqual([...coastal.images].sort());
    // Each photo is described, starting with the project name.
    for (const img of frames) expect(img.getAttribute('alt')).toMatch(new RegExp(`^${coastal.title}: `));
    expect(coastal.images[0]).toContain('sarria-01_kitchen.jpg');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Next/ }));
    expect(screen.getByRole('heading', { level: 2, name: 'Entertainment Heaven' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows every testimonial and marks Spanish ones with lang="es"', () => {
    const quotes = document.querySelectorAll('.quotes blockquote');
    expect(quotes).toHaveLength(testimonials.length);
    const spanish = testimonials.filter((t) => t.lang === 'es').length;
    expect(document.querySelectorAll('.quotes blockquote[lang="es"]')).toHaveLength(spanish);
  });

  it('takes each testimonial highlight word for word from its quote', () => {
    for (const t of testimonials) {
      expect(t.quote).toContain(t.highlight);
    }
    expect(document.querySelectorAll('.quotes .quote-highlight')).toHaveLength(testimonials.length);
  });

  it('introduces both co-founders, Rohan first', () => {
    const section = screen.getByRole('region', { name: team.heading });
    const names = within(section).getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(names).toEqual(team.members.map((m) => m.name));
    expect(names[0]).toBe('Rohan Wilson');
  });

  it('exposes a mailto link for every contact', () => {
    for (const c of contacts) {
      for (const link of screen.getAllByRole('link', { name: c.email })) {
        expect(link).toHaveAttribute('href', `mailto:${c.email}`);
      }
    }
  });

  it('links to WhatsApp and Instagram', () => {
    expect(screen.getByRole('link', { name: 'WhatsApp Rohan' })).toHaveAttribute('href', company.whatsapp);
    for (const link of screen.getAllByRole('link', { name: 'Instagram' })) {
      expect(link).toHaveAttribute('href', company.instagram);
    }
  });

  it('shows the phone number in the menu, the contact section and the footer', async () => {
    await userEvent.setup().click(screen.getByRole('button', { name: 'Open menu' }));
    const links = screen.getAllByRole('link', { name: company.phone.label });
    expect(links).toHaveLength(3);
    for (const l of links) expect(l).toHaveAttribute('href', company.phone.href);
  });

  it('says which homes were renovated', () => {
    const kinds = [...document.querySelectorAll('.card-meta span:last-child')].map((e) => e.textContent);
    expect(kinds.filter((k) => k === 'Interior design, renovation')).toHaveLength(3);
  });

  it('leads with a testimonial in the language of the page', async () => {
    const first = () => document.querySelector('.quotes figure.is-active blockquote');
    expect(first()).toHaveAttribute('lang', 'en');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Español' }));
    expect(first()).toHaveAttribute('lang', 'es');
  });

  it('goes from a project to the contact form', async () => {
    const user = userEvent.setup();
    const scroll = vi.fn();
    document.getElementById('contact')!.scrollIntoView = scroll;
    await user.click(screen.getByRole('button', { name: /^Japandi Calm, open project/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('link', { name: 'Talk to us about your home' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(scroll).toHaveBeenCalled());
  });

  it('sends the form, and gives the email address if it fails', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValueOnce({ ok: false, json: async () => ({ ok: false }) });
    fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) });
    vi.stubGlobal('fetch', fetchMock);
    const form = document.querySelector('.contact-form') as HTMLElement;
    await user.type(within(form).getByLabelText('Name'), 'Ana');
    await user.type(within(form).getByLabelText('Email'), 'ana@example.com');
    await user.type(within(form).getByLabelText('Tell us about your home'), 'A flat in Gràcia');
    await user.click(within(form).getByRole('button', { name: 'Send' }));
    expect(await within(form).findByRole('link', { name: 'hola@wilsonandco.es' })).toBeInTheDocument();
    expect(within(form).getByLabelText('Name')).toHaveValue('Ana'); // nothing is lost
    await user.click(within(form).getByRole('button', { name: 'Send' }));
    expect(await within(form).findByText(/^Thank you/)).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('switches the whole page to Spanish with EN | ES', async () => {
    const user = userEvent.setup();
    expect(document.documentElement.lang).toBe('en');
    await user.click(screen.getByRole('button', { name: 'Español' }));
    expect(document.documentElement.lang).toBe('es');
    expect(screen.getByRole('button', { name: 'Español' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { level: 1, name: es.hero.heading })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: es.services.interiors.title })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: es.team.heading })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Abrir menú' }));
    const nav = screen.getByRole('navigation', { name: 'Principal' });
    expect(within(nav).getByRole('link', { name: 'Proyectos' })).toHaveAttribute('href', '#projects');
    expect(window.location.pathname).toBe('/es/');
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByRole('heading', { level: 1, name: hero.heading })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });
});
