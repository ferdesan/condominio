import request from 'supertest';
import { AppDataSource } from '@/config/data-source';
import { Tenant } from '@/modules/tenants/tenant.entity';
import { mailService } from '@/shared/mail/mail.service';
import {
  seedUsers,
  setupTestContext,
  teardownTestContext,
  type TestContext,
} from '../helpers/test-context';

/**
 * "Esqueci minha senha" com o mesmo e-mail em duas administradoras.
 *
 * Arquivo proprio de proposito: a segunda administradora usa o e-mail do admin
 * do seed, e nos outros arquivos ele precisa continuar com uma conta so.
 */
describe('Recuperacao de senha com e-mail em mais de uma administradora', () => {
  let ctx: TestContext;
  const second = { slug: 'segunda-adm', name: 'Administradora Segunda' };
  let first: { slug: string; name: string };

  const forgot = (body: Record<string, unknown>) =>
    request(ctx.app).post(`${ctx.api}/auth/forgot-password`).send(body);

  const loginAs = (password: string, tenantSlug: string) =>
    request(ctx.app)
      .post(`${ctx.api}/auth/login`)
      .send({ email: seedUsers.admin, password, tenantSlug });

  beforeAll(async () => {
    ctx = await setupTestContext();
    first = await AppDataSource.getRepository(Tenant).findOneByOrFail({ id: ctx.seed.tenantId });

    const registered = await request(ctx.app).post(`${ctx.api}/auth/register`).send({
      tenantName: second.name,
      slug: second.slug,
      adminName: 'Admin da Segunda',
      email: seedUsers.admin,
      password: 'Demo@1234',
      acceptedTerms: true,
    });
    expect(registered.status).toBe(201);
  });

  afterAll(teardownTestContext);

  afterEach(() => jest.restoreAllMocks());

  it('cada conta recebe o seu link, e cada e-mail diz de qual administradora e', async () => {
    const send = jest.spyOn(mailService, 'sendPasswordResetEmail').mockResolvedValue(undefined);

    const response = await forgot({ email: seedUsers.admin });

    expect(response.status).toBe(202);
    expect(send).toHaveBeenCalledTimes(2);
    const mails = send.mock.calls.map(([mail]) => mail);
    expect(mails.map((mail) => mail.to)).toEqual([seedUsers.admin, seedUsers.admin]);
    expect(mails.map((mail) => mail.tenantName).sort()).toEqual([first.name, second.name].sort());
    expect(mails.every((mail) => mail.otherAccounts === 1)).toBe(true);
    expect(new Set(mails.map((mail) => mail.resetUrl)).size).toBe(2);
  });

  it('a resposta e a mesma de um e-mail sem conta: nao revela quantas existem', async () => {
    jest.spyOn(mailService, 'sendPasswordResetEmail').mockResolvedValue(undefined);

    const [duas, nenhuma] = await Promise.all([
      forgot({ email: seedUsers.admin }),
      forgot({ email: 'ninguem@exemplo.com' }),
    ]);

    expect(duas.status).toBe(nenhuma.status);
    expect(duas.body.data.message).toBe(nenhuma.body.data.message);
  });

  it('com a administradora informada, so aquela conta recebe', async () => {
    const send = jest.spyOn(mailService, 'sendPasswordResetEmail').mockResolvedValue(undefined);

    const response = await forgot({ email: seedUsers.admin, tenantSlug: second.slug });

    expect(response.status).toBe(202);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0][0].tenantName).toBe(second.name);
    // Uma conta so: a mensagem nao fala de outras.
    expect(send.mock.calls[0][0].otherAccounts).toBe(0);
  });

  it('cada link troca a senha so da sua conta', async () => {
    jest.spyOn(mailService, 'sendPasswordResetEmail').mockResolvedValue(undefined);

    const pedido = await forgot({ email: seedUsers.admin });
    const tokens = pedido.body.data.tokens as Array<{ tenantSlug: string; token: string }>;
    expect(tokens.map((entry) => entry.tenantSlug).sort()).toEqual(
      [first.slug, second.slug].sort(),
    );
    const daSegunda = tokens.find((entry) => entry.tenantSlug === second.slug)!.token;

    const reset = await request(ctx.app)
      .post(`${ctx.api}/auth/reset-password`)
      .send({ token: daSegunda, password: 'Nova@1234' });
    expect(reset.status).toBe(204);

    expect((await loginAs('Nova@1234', second.slug)).status).toBe(200);
    expect((await loginAs('Demo@1234', second.slug)).status).toBe(401);
    // A outra conta continua com a senha dela.
    expect((await loginAs('Demo@1234', first.slug)).status).toBe(200);
    expect((await loginAs('Nova@1234', first.slug)).status).toBe(401);
  });
});
