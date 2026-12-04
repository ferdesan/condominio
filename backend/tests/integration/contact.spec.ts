import request from 'supertest';
import { env } from '@/config/env';
import { mailService } from '@/shared/mail/mail.service';
import { setupTestContext, teardownTestContext, type TestContext } from '../helpers/test-context';

/**
 * O "Quero conhecer" da tela de abertura: rota publica, sem token, que entrega
 * a mensagem do visitante por e-mail.
 */
describe('Contato publico', () => {
  let ctx: TestContext;
  const original = { contact: env.CONTACT_EMAIL, vite: env.VITE_CONTACT_EMAIL };

  const valid = {
    name: 'Ana Souza',
    email: 'Ana@Exemplo.com',
    phone: '(48) 99999-0000',
    profile: 'Síndico',
    consent: true,
  };

  const send = (body: Record<string, unknown>) =>
    request(ctx.app).post(`${ctx.api}/public/contact`).send(body);

  beforeAll(async () => {
    ctx = await setupTestContext();
  });

  afterAll(teardownTestContext);

  beforeEach(() => {
    env.CONTACT_EMAIL = 'contato@condominio.app';
    env.VITE_CONTACT_EMAIL = undefined;
  });

  afterEach(() => {
    env.CONTACT_EMAIL = original.contact;
    env.VITE_CONTACT_EMAIL = original.vite;
    jest.restoreAllMocks();
  });

  it('envia a mensagem para o destino, com resposta para o visitante', async () => {
    const mail = jest.spyOn(mailService, 'sendContactRequest').mockResolvedValue(undefined);

    const response = await send(valid);

    expect(response.status).toBe(202);
    expect(response.body.data.message).toBe(
      'Recebemos sua mensagem. Vamos responder no e-mail informado.',
    );
    expect(mail).toHaveBeenCalledTimes(1);
    expect(mail.mock.calls[0][0]).toMatchObject({
      to: 'contato@condominio.app',
      name: 'Ana Souza',
      email: 'ana@exemplo.com',
      phone: '(48) 99999-0000',
      profile: 'Síndico',
    });
  });

  it('nao exige token', async () => {
    jest.spyOn(mailService, 'sendContactRequest').mockResolvedValue(undefined);

    const response = await send(valid);

    expect(response.status).not.toBe(401);
  });

  it('sem CONTACT_EMAIL usa o VITE_CONTACT_EMAIL do build do front', async () => {
    env.CONTACT_EMAIL = undefined;
    env.VITE_CONTACT_EMAIL = ' vendas@condominio.app ';
    const mail = jest.spyOn(mailService, 'sendContactRequest').mockResolvedValue(undefined);

    expect((await send(valid)).status).toBe(202);
    expect(mail.mock.calls[0][0].to).toBe('vendas@condominio.app');
  });

  it('telefone em branco conta como nao informado', async () => {
    const mail = jest.spyOn(mailService, 'sendContactRequest').mockResolvedValue(undefined);

    expect((await send({ ...valid, phone: '  ' })).status).toBe(202);
    expect(mail.mock.calls[0][0].phone).toBeUndefined();
  });

  it('recusa sem consentimento e aponta os campos invalidos', async () => {
    const mail = jest.spyOn(mailService, 'sendContactRequest').mockResolvedValue(undefined);

    const response = await send({ ...valid, name: 'A', phone: 'abc', consent: false });

    expect(response.status).toBe(422);
    const fields = response.body.error.details.map((detail: { field: string }) => detail.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'phone', 'consent']));
    expect(mail).not.toHaveBeenCalled();
  });

  it('recusa quebra de linha no nome, que iria para o assunto', async () => {
    const response = await send({ ...valid, name: 'Ana\r\nBcc: alguem@exemplo.com' });

    expect(response.status).toBe(422);
  });

  it('isca preenchida: responde sucesso e nao envia nada', async () => {
    const mail = jest.spyOn(mailService, 'sendContactRequest').mockResolvedValue(undefined);

    const response = await send({ ...valid, website: 'https://spam.example' });

    expect(response.status).toBe(202);
    expect(mail).not.toHaveBeenCalled();
  });

  it('sem destino configurado responde 503 em vez de fingir que enviou', async () => {
    env.CONTACT_EMAIL = 'nao-e-email';
    const mail = jest.spyOn(mailService, 'sendContactRequest').mockResolvedValue(undefined);

    const response = await send(valid);

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('CONTACT_UNAVAILABLE');
    expect(mail).not.toHaveBeenCalled();
  });

  it('falha do SMTP vira 503 com orientacao, e nao erro interno', async () => {
    jest
      .spyOn(mailService, 'sendContactRequest')
      .mockRejectedValue(
        Object.assign(new Error('Greeting never received'), { code: 'ETIMEDOUT' }),
      );

    const response = await send(valid);

    expect(response.status).toBe(503);
    expect(response.body.error.message).toContain('WhatsApp');
  });
});
