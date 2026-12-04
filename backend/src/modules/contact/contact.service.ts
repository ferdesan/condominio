import { env } from '@/config/env';
import { logger } from '@/config/logger';
import { AppError } from '@/shared/errors';
import { mailService, type MailService } from '@/shared/mail/mail.service';
import { describeMailError, mailDeliveryAvailable } from '@/shared/mail/mailer';
import type { ContactRequestDTO } from './contact.schema';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Para onde vai o "Quero conhecer": `CONTACT_EMAIL` ou, sem ele, o
 * `VITE_CONTACT_EMAIL` do build do front. Valor invalido conta como ausente.
 */
export function contactDestination(): string | null {
  for (const raw of [env.CONTACT_EMAIL, env.VITE_CONTACT_EMAIL]) {
    const value = raw?.trim();
    if (value && EMAIL.test(value)) return value;
  }
  return null;
}

/** O contato nao pode ser entregue agora: sem destino, sem SMTP ou com o SMTP fora. */
export class ContactUnavailableError extends AppError {
  constructor(message = 'O envio por e-mail esta indisponivel no momento. Tente pelo WhatsApp.') {
    super(message, 503, 'CONTACT_UNAVAILABLE');
  }
}

/**
 * O "Quero conhecer" da tela de abertura, versao 2: o servidor envia o e-mail.
 *
 * Na versao 1 o botao abria o programa de e-mail do visitante com um `mailto:`,
 * e no computador isso virava a janela do sistema perguntando qual aplicativo
 * usar. Agora o visitante clica e a mensagem chega, sem sair da pagina.
 */
export class ContactService {
  constructor(
    private readonly mail: MailService = mailService,
    private readonly destination: () => string | null = contactDestination,
    private readonly deliveryAvailable: () => boolean = mailDeliveryAvailable,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async send(dto: ContactRequestDTO): Promise<void> {
    if (dto.website) {
      logger.warn('Contato descartado: campo isca preenchido');
      return;
    }

    const to = this.destination();
    if (!to || !this.deliveryAvailable()) {
      // Confirmar o envio aqui seria mentir para o visitante: a mensagem nao
      // chegaria a ninguem.
      logger.error('Contato nao enviado: sem destino (CONTACT_EMAIL) ou sem SMTP configurado');
      throw new ContactUnavailableError();
    }

    try {
      await this.mail.sendContactRequest({
        to,
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        profile: dto.profile,
        sentAt: this.now(),
      });
    } catch (error) {
      logger.error(`Contato nao enviado: ${describeMailError(error)}`);
      throw new ContactUnavailableError(
        'Nao conseguimos enviar agora. Tente de novo em instantes ou chame no WhatsApp.',
      );
    }
  }
}

export const contactService = new ContactService();
