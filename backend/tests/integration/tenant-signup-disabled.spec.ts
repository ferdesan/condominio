import request from 'supertest';
import { AppDataSource } from '@/config/data-source';
import { env } from '@/config/env';
import { buildOpenApiDocument } from '@/config/swagger';
import { Tenant } from '@/modules/tenants/tenant.entity';
import {
  login,
  setupTestContext,
  teardownTestContext,
  type AuthenticatedAgent,
  type TestContext,
} from '../helpers/test-context';

/**
 * `TENANT_SIGNUP_ENABLED` desligado, o default de producao.
 *
 * `tests/setup.ts` liga a variavel para os testes de isolamento; aqui ela e
 * desligada em tempo de execucao, porque a rota a le a cada requisicao.
 */

const PAYLOAD = {
  tenantName: 'Administradora Estranha',
  adminName: 'Pessoa Estranha',
  email: 'estranha@exemplo.com.br',
  password: 'Demo@1234',
  acceptedTerms: true,
};

function tenantCount(): Promise<number> {
  return AppDataSource.getRepository(Tenant).count();
}

describe('Cadastro de administradora desligado', () => {
  let ctx: TestContext;
  let admin: AuthenticatedAgent;

  beforeAll(async () => {
    ctx = await setupTestContext();
    admin = await login(ctx, 'admin@horizonte.com.br');
  });

  afterEach(() => {
    env.TENANT_SIGNUP_ENABLED = true;
  });

  afterAll(async () => {
    await teardownTestContext();
  });

  it('UT-SIGNUP-01: sem login, responde igual a um caminho inexistente e nao cria nada', async () => {
    env.TENANT_SIGNUP_ENABLED = false;
    const before = await tenantCount();

    const signup = await request(ctx.app).post(`${ctx.api}/auth/register`).send(PAYLOAD);
    const missing = await request(ctx.app).post(`${ctx.api}/auth/nao-existe`).send(PAYLOAD);

    // Caminho inexistente em /api cai no `authenticate`: 401 para anonimo.
    expect(missing.status).toBe(401);
    expect(signup.status).toBe(missing.status);
    expect(signup.body.error.code).toBe(missing.body.error.code);
    expect(signup.body.error.message).toBe(missing.body.error.message);
    expect(await tenantCount()).toBe(before);
  });

  it('UT-SIGNUP-02: com login, responde o mesmo 404 de um caminho inexistente', async () => {
    env.TENANT_SIGNUP_ENABLED = false;

    const signup = await admin.post('/auth/register').send(PAYLOAD);
    const missing = await admin.post('/auth/nao-existe').send(PAYLOAD);

    expect(missing.status).toBe(404);
    expect(signup.status).toBe(404);
    expect(signup.body.error.code).toBe('NOT_FOUND');
    expect(signup.body.error.message).toBe(`Rota POST ${ctx.api}/auth/register nao encontrado.`);
  });

  it('UT-SIGNUP-03: payload invalido nao revela a validacao da rota', async () => {
    env.TENANT_SIGNUP_ENABLED = false;

    const response = await request(ctx.app).post(`${ctx.api}/auth/register`).send({});

    // Ligada, isto seria 422 com os campos que faltam.
    expect(response.status).toBe(401);
  });

  it('UT-SIGNUP-04: o Swagger deixa de listar a rota', () => {
    env.TENANT_SIGNUP_ENABLED = false;

    const paths = buildOpenApiDocument().paths as Record<string, unknown>;

    expect(paths['/auth/register']).toBeUndefined();
    expect(paths['/auth/login']).toBeDefined();
  });

  it('UT-SIGNUP-05: ligado, o cadastro funciona e o Swagger lista a rota', async () => {
    env.TENANT_SIGNUP_ENABLED = true;
    const before = await tenantCount();

    const response = await request(ctx.app).post(`${ctx.api}/auth/register`).send(PAYLOAD);

    expect(response.status).toBe(201);
    expect(await tenantCount()).toBe(before + 1);
    const paths = buildOpenApiDocument().paths as Record<string, unknown>;
    expect(paths['/auth/register']).toBeDefined();
  });
});
