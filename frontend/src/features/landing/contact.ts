/**
 * O contato "Quero conhecer" da tela de abertura, versao 1: sem backend.
 *
 * O visitante preenche o formulario e o sistema abre o e-mail ou o WhatsApp
 * dele com a mensagem pronta. Quem envia e o proprio visitante, entao nada
 * passa pelo servidor e nao ha endpoint publico para proteger de spam. A
 * versao 2, com `POST /api/v1/public/leads`, fica para quando houver volume que
 * justifique.
 *
 * **Os destinos vem do ambiente, e nao do codigo.** `VITE_CONTACT_EMAIL` e
 * `VITE_CONTACT_WHATSAPP` sao lidos no build. Sem nenhum dos dois, a tela de
 * abertura nao mostra o formulario nem o botao "Quero conhecer": um formulario
 * sem destino seria pior do que nenhum. A leitura acontece a cada chamada, e nao
 * no carregamento do modulo, para que os testes possam trocar o ambiente.
 */

export type ContactChannel = 'email' | 'whatsapp';

export interface ContactDestinations {
  email: string | null;
  /** So digitos, com DDI e DDD, como o `wa.me` exige. */
  whatsapp: string | null;
}

export const PROFILES = ['Administradora', 'Síndico', 'Morador', 'Outro'] as const;

export type ContactProfile = (typeof PROFILES)[number];

export interface ContactRequest {
  name: string;
  email: string;
  phone?: string;
  profile: ContactProfile;
}

export const CONTACT_SUBJECT = 'Quero conhecer o Condomínio SaaS';

function readEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
}

function readWhatsApp(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const digits = raw.replace(/\D/g, '');
  // DDI + DDD + numero: menos que isso nao abre conversa nenhuma no `wa.me`.
  return digits.length >= 10 ? digits : null;
}

/** Os destinos configurados no build. Valor invalido conta como ausente. */
export function contactDestinations(): ContactDestinations {
  return {
    email: readEmail(import.meta.env.VITE_CONTACT_EMAIL),
    whatsapp: readWhatsApp(import.meta.env.VITE_CONTACT_WHATSAPP),
  };
}

export function hasContactChannel(destinations: ContactDestinations): boolean {
  return destinations.email !== null || destinations.whatsapp !== null;
}

/** O texto que o visitante vai enviar, igual nos dois canais. */
export function contactMessage(request: ContactRequest): string {
  const lines = [
    'Olá! Quero conhecer o Condomínio SaaS.',
    '',
    `Nome: ${request.name.trim()}`,
    `E-mail: ${request.email.trim()}`,
  ];
  const phone = request.phone?.trim();
  if (phone) lines.push(`WhatsApp: ${phone}`);
  lines.push(`Perfil: ${request.profile}`);
  return lines.join('\n');
}

export function mailtoHref(to: string, request: ContactRequest): string {
  const subject = encodeURIComponent(CONTACT_SUBJECT);
  const body = encodeURIComponent(contactMessage(request));
  return `mailto:${to}?subject=${subject}&body=${body}`;
}

export function whatsAppHref(number: string, request: ContactRequest): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(contactMessage(request))}`;
}

/**
 * Abre o canal escolhido. O e-mail abre na mesma aba (`_self`), porque o
 * navegador entrega o `mailto:` ao programa de e-mail e a pagina continua onde
 * estava; numa aba nova sobraria uma aba em branco. O WhatsApp abre em outra
 * aba, para o visitante nao perder a pagina.
 */
export function openContact(channel: ContactChannel, href: string): void {
  if (channel === 'email') {
    window.open(href, '_self');
    return;
  }
  window.open(href, '_blank', 'noopener,noreferrer');
}
