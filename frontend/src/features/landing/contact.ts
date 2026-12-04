/**
 * O contato "Quero conhecer" da tela de abertura.
 *
 * - **E-mail:** quem envia e o servidor (`POST /public/contact`), pelo SMTP da
 *   API. Na primeira versao o botao abria o programa de e-mail do visitante com
 *   um `mailto:`, e no computador isso virava a janela do sistema perguntando
 *   qual aplicativo usar: quem so queria mandar uma mensagem ficava sem saida.
 * - **WhatsApp:** abre a conversa do visitante com a mensagem pronta. Ali o
 *   aplicativo e o canal, entao abrir e o esperado.
 *
 * **Os destinos vem do ambiente, e nao do codigo.** `VITE_CONTACT_EMAIL` e
 * `VITE_CONTACT_WHATSAPP` sao lidos no build. Sem nenhum dos dois, a tela de
 * abertura nao mostra o formulario nem o botao "Quero conhecer": um formulario
 * sem destino seria pior do que nenhum. O e-mail aqui so liga o botao; o
 * servidor le o mesmo endereco (ou o seu `CONTACT_EMAIL`). A leitura acontece a
 * cada chamada, e nao no carregamento do modulo, para que os testes possam
 * trocar o ambiente.
 */

import { apiPost } from '@/lib/api';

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

/** DDI do Brasil, que o `wa.me` exige e quem configura costuma esquecer. */
const BRAZIL_DDI = '55';

function readEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const value = raw.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
}

/**
 * O numero no formato do `wa.me`: DDI, DDD e numero, so digitos.
 *
 * Sem o DDI, o `wa.me` le os primeiros digitos como codigo de pais — `48...`
 * vira Polonia — e a conversa abre com um desconhecido. Por isso 10 ou 11
 * digitos (DDD e numero) ganham o 55. Numero de outro pais precisa comecar
 * com `+`, que diz que o codigo do pais ja esta ali.
 */
function readWhatsApp(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const international = raw.trim().startsWith('+');
  const digits = raw.replace(/\D/g, '').replace(/^0+/, '');
  const withDdi =
    !international && (digits.length === 10 || digits.length === 11) ? BRAZIL_DDI + digits : digits;
  // DDI + DDD + numero: menos que isso nao abre conversa nenhuma.
  return withDdi.length >= 10 ? withDdi : null;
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

/** O texto que o visitante manda pelo WhatsApp. */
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

export function whatsAppHref(number: string, request: ContactRequest): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(contactMessage(request))}`;
}

/** Em outra aba, para o visitante nao perder a pagina. */
export function openWhatsApp(href: string): void {
  window.open(href, '_blank', 'noopener,noreferrer');
}

/**
 * Envia o contato pelo servidor. So e chamado depois que o visitante marcou o
 * consentimento, que vai junto como registro. `website` e o campo isca do
 * formulario: gente deixa vazio, robo preenche, e o servidor descarta.
 */
export async function sendContactEmail(request: ContactRequest, website?: string): Promise<void> {
  const phone = request.phone?.trim();
  await apiPost('/public/contact', {
    name: request.name.trim(),
    email: request.email.trim(),
    ...(phone ? { phone } : {}),
    profile: request.profile,
    consent: true,
    ...(website ? { website } : {}),
  });
}
