import { MailService } from '@/shared/mail/mail.service';
import type { MailSender, OutboundMail } from '@/shared/mail/mailer';

function recordingSender(): { sender: MailSender; sent: OutboundMail[] } {
  const sent: OutboundMail[] = [];
  return {
    sent,
    sender: {
      send: async (mail) => {
        sent.push(mail);
      },
    },
  };
}

describe('MailService', () => {
  it('monta o e-mail de redefinicao com link, prazo e destinatario', async () => {
    const { sender, sent } = recordingSender();
    const service = new MailService(sender);
    const resetUrl = 'http://localhost:5173/redefinir-senha?token=abc123';

    await service.sendPasswordResetEmail({
      to: 'sindico@parqueflores.com.br',
      name: 'Maria Silva',
      resetUrl,
      expiresMinutes: 30,
    });

    expect(sent).toHaveLength(1);
    const mail = sent[0];
    expect(mail.to).toBe('sindico@parqueflores.com.br');
    expect(mail.subject).toContain('Redefinicao de senha');
    expect(mail.text).toContain('Ola, Maria Silva.');
    expect(mail.text).toContain(resetUrl);
    expect(mail.text).toContain('30 minutos');
    expect(mail.html).toContain(`href="${resetUrl}"`);
  });

  it('escapa o nome do usuario antes de injetar no HTML', async () => {
    const { sender, sent } = recordingSender();
    const service = new MailService(sender);

    await service.sendPasswordResetEmail({
      to: 'x@y.com',
      name: '<img src=x onerror=alert(1)>',
      resetUrl: 'http://localhost:5173/redefinir-senha?token=abc',
      expiresMinutes: 30,
    });

    expect(sent[0].html).not.toContain('<img');
    expect(sent[0].html).toContain('&lt;img');
  });

  it('funciona sem nome de usuario', async () => {
    const { sender, sent } = recordingSender();
    const service = new MailService(sender);

    await service.sendPasswordResetEmail({
      to: 'x@y.com',
      name: '',
      resetUrl: 'http://localhost:5173/redefinir-senha?token=abc',
      expiresMinutes: 30,
    });

    expect(sent[0].text).toContain('Ola.');
  });

  describe('redefinicao com o e-mail em mais de uma administradora', () => {
    const base = {
      to: 'admin@horizonte.com.br',
      name: 'Ana',
      resetUrl: 'http://localhost:5173/redefinir-senha?token=abc',
      expiresMinutes: 30,
    };

    it('diz de qual administradora e o link, no assunto e no texto', async () => {
      const { sender, sent } = recordingSender();

      await new MailService(sender).sendPasswordResetEmail({
        ...base,
        tenantName: 'Administradora Segunda',
        otherAccounts: 1,
      });

      expect(sent[0].subject).toContain('(Administradora Segunda)');
      expect(sent[0].text).toContain('sua conta na administradora Administradora Segunda.');
      expect(sent[0].text).toContain('cada conta recebe uma mensagem com o seu proprio link');
      expect(sent[0].html).toContain('cada conta recebe uma mensagem com o seu proprio link');
    });

    it('com uma conta so, nao fala de outras', async () => {
      const { sender, sent } = recordingSender();

      await new MailService(sender).sendPasswordResetEmail({
        ...base,
        tenantName: 'Ferdesan System',
        otherAccounts: 0,
      });

      expect(sent[0].text).toContain('na administradora Ferdesan System.');
      expect(sent[0].text).not.toContain('mais de uma administradora');
    });

    it('escapa o nome da administradora no HTML', async () => {
      const { sender, sent } = recordingSender();

      await new MailService(sender).sendPasswordResetEmail({
        ...base,
        tenantName: '<b>Adm</b>',
      });

      expect(sent[0].html).not.toContain('<b>Adm</b>');
      expect(sent[0].html).toContain('&lt;b&gt;Adm&lt;/b&gt;');
    });
  });

  describe('contato da tela de abertura', () => {
    const contact = {
      to: 'contato@condominio.app',
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      phone: '(48) 99999-0000',
      profile: 'Síndico',
      // 18:30 em Brasilia: o servidor pode rodar em UTC.
      sentAt: new Date('2026-12-04T21:30:00Z'),
    };

    it('vai para o destino e a resposta vai para o visitante', async () => {
      const { sender, sent } = recordingSender();

      await new MailService(sender).sendContactRequest(contact);

      expect(sent[0].to).toBe('contato@condominio.app');
      expect(sent[0].replyTo).toBe('ana@exemplo.com');
      expect(sent[0].subject).toContain('Ana Souza');
      expect(sent[0].text).toContain('E-mail: ana@exemplo.com');
      expect(sent[0].text).toContain('WhatsApp: (48) 99999-0000');
      expect(sent[0].text).toContain('Perfil: Síndico');
    });

    it('registra o consentimento no horario de Brasilia', async () => {
      const { sender, sent } = recordingSender();

      await new MailService(sender).sendContactRequest(contact);

      expect(sent[0].text).toContain('04/12/2026');
      expect(sent[0].text).toContain('18:30');
    });

    it('omite o WhatsApp nao informado e escapa o HTML', async () => {
      const { sender, sent } = recordingSender();

      await new MailService(sender).sendContactRequest({
        ...contact,
        name: '<b>Ana</b>',
        phone: undefined,
      });

      expect(sent[0].text).not.toContain('WhatsApp:');
      expect(sent[0].html).not.toContain('<b>Ana</b>');
      expect(sent[0].html).toContain('&lt;b&gt;Ana&lt;/b&gt;');
    });
  });
});
