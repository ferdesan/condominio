import request from 'supertest';
import { AppDataSource } from '@/config/data-source';
import { Tenant } from '@/modules/tenants/tenant.entity';
import {
  seedUsers,
  setupTestContext,
  teardownTestContext,
  type TestContext,
} from '../helpers/test-context';

/**
 * O mesmo e-mail e a mesma senha em duas administradoras.
 *
 * Arquivo proprio de proposito: a segunda administradora usa o e-mail do admin
 * do seed, e nos outros arquivos o login dele sem `tenantSlug` precisa
 * continuar entrando direto.
 */
describe('Login com e-mail em mais de uma administradora', () => {
  let ctx: TestContext;
  const second = { slug: 'segunda-adm', name: 'Administradora Segunda' };
  let first: { slug: string; name: string };

  const loginAs = (body: Record<string, unknown>) =>
    request(ctx.app).post(`${ctx.api}/auth/login`).send(body);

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

  it('sem a administradora, responde 409 com as opcoes para escolher', async () => {
    const response = await loginAs({ email: seedUsers.admin, password: 'Demo@1234' });

    expect(response.status).toBe(409);
    const [detail] = response.body.error.details;
    expect(detail).toMatchObject({ field: 'tenantSlug', code: 'TENANT_REQUIRED' });
    expect(detail.options).toHaveLength(2);
    expect(detail.options).toEqual(
      expect.arrayContaining([
        { value: second.slug, label: second.name },
        { value: first.slug, label: first.name },
      ]),
    );
    // Em ordem alfabetica, como o usuario vai procurar.
    const labels = detail.options.map((option: { label: string }) => option.label);
    expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, 'pt-BR')));
  });

  it('com a administradora escolhida, entra nela', async () => {
    const response = await loginAs({
      email: seedUsers.admin,
      password: 'Demo@1234',
      tenantSlug: second.slug,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.user.tenant.slug).toBe(second.slug);
  });

  it('a outra opcao tambem entra, cada uma na sua', async () => {
    const response = await loginAs({
      email: seedUsers.admin,
      password: 'Demo@1234',
      tenantSlug: first.slug,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.user.tenant.slug).toBe(first.slug);
  });

  it('senha errada continua 401, sem lista nenhuma', async () => {
    const response = await loginAs({ email: seedUsers.admin, password: 'SenhaErrada1' });

    expect(response.status).toBe(401);
    expect(response.body.error.details).toBeUndefined();
    expect(JSON.stringify(response.body)).not.toContain(second.name);
  });

  it('administradora que nao existe nao revela nada', async () => {
    const response = await loginAs({
      email: seedUsers.admin,
      password: 'Demo@1234',
      tenantSlug: 'nao-existe',
    });

    expect(response.status).toBe(401);
    expect(response.body.error.message).toBe('E-mail ou senha invalidos.');
  });
});
