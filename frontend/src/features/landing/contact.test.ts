import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  CONTACT_SUBJECT,
  contactDestinations,
  contactMessage,
  hasContactChannel,
  mailtoHref,
  whatsAppHref,
  type ContactRequest,
} from './contact';

const REQUEST: ContactRequest = {
  name: '  Ana Souza ',
  email: 'ana@exemplo.com',
  phone: '(48) 99999-0000',
  profile: 'Síndico',
};

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('contactDestinations', () => {
  it('sem configuração não ha canal nenhum', () => {
    vi.stubEnv('VITE_CONTACT_EMAIL', '');
    vi.stubEnv('VITE_CONTACT_WHATSAPP', '');

    const destinations = contactDestinations();

    expect(destinations).toEqual({ email: null, whatsapp: null });
    expect(hasContactChannel(destinations)).toBe(false);
  });

  it('le o e-mail e reduz o WhatsApp a digitos', () => {
    vi.stubEnv('VITE_CONTACT_EMAIL', ' contato@exemplo.com ');
    vi.stubEnv('VITE_CONTACT_WHATSAPP', '+55 (48) 99999-0000');

    expect(contactDestinations()).toEqual({
      email: 'contato@exemplo.com',
      whatsapp: '5548999990000',
    });
  });

  it('valor invalido conta como ausente, e não como destino quebrado', () => {
    vi.stubEnv('VITE_CONTACT_EMAIL', 'nao-e-email');
    vi.stubEnv('VITE_CONTACT_WHATSAPP', '1234');

    expect(hasContactChannel(contactDestinations())).toBe(false);
  });
});

describe('a mensagem', () => {
  it('leva os campos preenchidos, sem espaços nas pontas', () => {
    expect(contactMessage(REQUEST)).toBe(
      [
        'Olá! Quero conhecer o Condomínio SaaS.',
        '',
        'Nome: Ana Souza',
        'E-mail: ana@exemplo.com',
        'WhatsApp: (48) 99999-0000',
        'Perfil: Síndico',
      ].join('\n'),
    );
  });

  it('omite o WhatsApp quando o visitante não informou', () => {
    expect(contactMessage({ ...REQUEST, phone: '  ' })).not.toContain('WhatsApp:');
  });

  it('o mailto leva assunto e corpo codificados', () => {
    const href = mailtoHref('contato@exemplo.com', REQUEST);
    const url = new URL(href);

    expect(url.protocol).toBe('mailto:');
    expect(url.pathname).toBe('contato@exemplo.com');
    expect(url.searchParams.get('subject')).toBe(CONTACT_SUBJECT);
    expect(url.searchParams.get('body')).toBe(contactMessage(REQUEST));
  });

  it('o link do WhatsApp aponta para o numero com o texto pronto', () => {
    const url = new URL(whatsAppHref('5548999990000', REQUEST));

    expect(url.origin + url.pathname).toBe('https://wa.me/5548999990000');
    expect(url.searchParams.get('text')).toBe(contactMessage(REQUEST));
  });
});
