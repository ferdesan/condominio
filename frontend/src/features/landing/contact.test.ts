import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiPost } from '@/lib/api';
import {
  contactDestinations,
  contactMessage,
  hasContactChannel,
  sendContactEmail,
  whatsAppHref,
  type ContactRequest,
} from './contact';

vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return { ...actual, apiPost: vi.fn() };
});

const REQUEST: ContactRequest = {
  name: '  Ana Souza ',
  email: 'ana@exemplo.com',
  phone: '(48) 99999-0000',
  profile: 'Síndico',
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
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

  it('sem o DDI, o WhatsApp ganha o 55 do Brasil', () => {
    // `wa.me/48...` abriria a conversa com um numero da Polonia.
    for (const [raw, expected] of [
      ['48999990000', '5548999990000'],
      ['(48) 3333-0000', '554833330000'],
      ['048 99999-0000', '5548999990000'],
      ['5548999990000', '5548999990000'],
    ] as const) {
      vi.stubEnv('VITE_CONTACT_WHATSAPP', raw);
      expect(contactDestinations().whatsapp, raw).toBe(expected);
    }
  });

  it('numero com + e de outro pais e fica como esta', () => {
    vi.stubEnv('VITE_CONTACT_WHATSAPP', '+1 555 123 4567');

    expect(contactDestinations().whatsapp).toBe('15551234567');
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

  it('o link do WhatsApp aponta para o numero com o texto pronto', () => {
    const url = new URL(whatsAppHref('5548999990000', REQUEST));

    expect(url.origin + url.pathname).toBe('https://wa.me/5548999990000');
    expect(url.searchParams.get('text')).toBe(contactMessage(REQUEST));
  });
});

describe('envio por e-mail', () => {
  it('vai pelo servidor, com o consentimento e sem espaços nas pontas', async () => {
    await sendContactEmail(REQUEST);

    expect(apiPost).toHaveBeenCalledWith('/public/contact', {
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      phone: '(48) 99999-0000',
      profile: 'Síndico',
      consent: true,
    });
  });

  it('não manda telefone em branco nem a isca vazia', async () => {
    await sendContactEmail({ ...REQUEST, phone: '  ' }, '');

    const body = vi.mocked(apiPost).mock.calls[0][1] as Record<string, unknown>;
    expect(body).not.toHaveProperty('phone');
    expect(body).not.toHaveProperty('website');
  });
});
