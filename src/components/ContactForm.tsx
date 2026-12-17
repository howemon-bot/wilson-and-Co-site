import { useState, type FormEvent } from 'react';
import { contacts } from '../content';
import { useLang } from '../i18n';
import { trackForm } from '../analytics';

const general = contacts.find((c) => c.general) ?? contacts[contacts.length - 1];

// Sends to public/contact.php on SiteGround, which emails hola@. If that fails
// (or on the GitHub preview, which has no PHP) the visitor gets the address.
export function ContactForm() {
  const { t, lang } = useLang();
  const f = t.form;
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === 'sending') return;
    const form = e.currentTarget;
    setState('sending');
    try {
      const body = new FormData(form);
      body.set('lang', lang);
      const res = await fetch(`${import.meta.env.BASE_URL}contact.php`, { method: 'POST', body });
      const reply = await res.json();
      if (!res.ok || reply.ok !== true) throw new Error('not sent');
      form.reset();
      setState('sent');
      trackForm();
    } catch {
      setState('failed');
    }
  }

  return (
    <form className="contact-form" onSubmit={onSubmit}>
      <label>
        <span>{f.name}</span>
        <input name="name" autoComplete="name" maxLength={100} required />
      </label>
      <label>
        <span>{f.email}</span>
        <input name="email" type="email" autoComplete="email" maxLength={200} required />
      </label>
      <label>
        <span>
          {f.area} ({f.areaHint})
        </span>
        <input name="area" maxLength={100} />
      </label>
      <label className="is-wide">
        <span>{f.message}</span>
        <textarea name="message" rows={4} maxLength={4000} required />
      </label>
      {/* Hidden from people; only spam robots fill it in. */}
      <input className="contact-trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="contact-send">
        <button type="submit" className="talk" disabled={state === 'sending'}>
          {state === 'sending' ? f.sending : f.send}
        </button>
        <p className="contact-note">{f.note}</p>
      </div>
      <p className="contact-status" role="status">
        {state === 'sent' && f.sent}
        {state === 'failed' && (
          <>
            {f.failed} <a href={`mailto:${general.email}`}>{general.email}</a>.
          </>
        )}
      </p>
    </form>
  );
}
