import { env } from '@/config/env';
import { mailer, type MailSender } from './mailer';

export type PasswordResetMail = {
  to: string;
  name: string;
  resetUrl: string;
  expiresMinutes: number;
};

export type ContactRequestMail = {
  to: string;
  name: string;
  email: string;
  phone?: string;
  profile: string;
  /** Quando o visitante enviou e consentiu. */
  sentAt: Date;
};

/** Data e hora de Brasilia: o servidor pode rodar em UTC. */
const BRASILIA_DATE_TIME = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
  timeStyle: 'short',
});

/** Escapa conteudo do usuario antes de entrar no HTML do e-mail. */
function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char,
  );
}

/**
 * E-mails transacionais. Modelos enxutos e inline: nao ha template engine no
 * projeto e duas mensagens nao justificam uma.
 */
export class MailService {
  constructor(private readonly sender: MailSender = mailer) {}

  /**
   * Link de redefinicao de senha. O token chega em claro aqui e em mais lugar
   * nenhum — no banco fica apenas o hash SHA-256 gravado pelo `auth.service`.
   */
  async sendPasswordResetEmail(input: PasswordResetMail): Promise<void> {
    const subject = `Redefinicao de senha — ${env.APP_NAME}`;
    const greeting = input.name ? `Ola, ${escapeHtml(input.name)}.` : 'Ola.';

    const text = [
      greeting,
      '',
      'Recebemos um pedido para redefinir a senha da sua conta.',
      `Acesse o link abaixo para escolher uma nova senha (vale por ${input.expiresMinutes} minutos):`,
      '',
      input.resetUrl,
      '',
      'Se nao foi voce, ignore esta mensagem: sua senha atual continua valendo.',
      'A troca de senha encerra as sessoes abertas em todos os aparelhos.',
    ].join('\n');

    const html = `
      <div style="font-family: sans-serif; line-height: 1.5; color: #1f2937;">
        <p>${greeting}</p>
        <p>Recebemos um pedido para redefinir a senha da sua conta.</p>
        <p style="margin: 24px 0;">
          <a href="${escapeHtml(input.resetUrl)}"
             style="background: #2563eb; color: #ffffff; padding: 12px 20px;
                    border-radius: 6px; text-decoration: none; display: inline-block;">
            Definir nova senha
          </a>
        </p>
        <p>O link vale por ${input.expiresMinutes} minutos. Se o botao nao funcionar, copie e cole no navegador:</p>
        <p style="word-break: break-all; color: #6b7280;">${escapeHtml(input.resetUrl)}</p>
        <p>Se nao foi voce, ignore esta mensagem: sua senha atual continua valendo. A troca de senha encerra as sessoes abertas em todos os aparelhos.</p>
      </div>`.trim();

    await this.sender.send({ to: input.to, subject, text, html });
  }

  /**
   * O "Quero conhecer" da tela de abertura, entregue a quem atende os
   * interessados. O `replyTo` e o e-mail do visitante: responder a mensagem ja
   * fala com ele, sem copiar endereco.
   */
  async sendContactRequest(input: ContactRequestMail): Promise<void> {
    const subject = `Quero conhecer o ${env.APP_NAME}: ${input.name}`;
    const fields: Array<[string, string]> = [
      ['Nome', input.name],
      ['E-mail', input.email],
      ...(input.phone ? ([['WhatsApp', input.phone]] as Array<[string, string]>) : []),
      ['Perfil', input.profile],
    ];
    const consent = `O visitante autorizou o contato (LGPD) em ${BRASILIA_DATE_TIME.format(input.sentAt)}, horario de Brasilia.`;

    const text = [
      'Nova mensagem enviada pela tela de abertura.',
      '',
      ...fields.map(([label, value]) => `${label}: ${value}`),
      '',
      consent,
      'Responda este e-mail para falar direto com quem enviou.',
    ].join('\n');

    const rows = fields
      .map(
        ([label, value]) =>
          `<tr><td style="padding: 4px 16px 4px 0; color: #6b7280;">${label}</td><td style="padding: 4px 0;">${escapeHtml(value)}</td></tr>`,
      )
      .join('');

    const html = `
      <div style="font-family: sans-serif; line-height: 1.5; color: #1f2937;">
        <p>Nova mensagem enviada pela tela de abertura.</p>
        <table style="border-collapse: collapse;">${rows}</table>
        <p style="color: #6b7280;">${consent}</p>
        <p>Responda este e-mail para falar direto com quem enviou.</p>
      </div>`.trim();

    await this.sender.send({ to: input.to, replyTo: input.email, subject, text, html });
  }
}

export const mailService = new MailService();
