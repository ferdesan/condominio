import { AppDataSource } from '@/config/data-source';
import { Condominium } from '@/modules/condominiums/condominium.entity';
import { Role } from '@/modules/roles/role.entity';
import { User } from '@/modules/users/user.entity';
import { ROLE_STAFF } from '@/shared/constants/roles';
import { hashPassword } from '@/shared/utils/password.util';
import {
  login,
  setupTestContext,
  teardownTestContext,
  type AuthenticatedAgent,
  type TestContext,
} from '../helpers/test-context';

/**
 * Filtro `condominiumId` da listagem de usuarios.
 *
 * Seed: o administrador nao tem vinculo (conta global); sindico, portaria e
 * morador estao vinculados ao condominio seed. Este arquivo acrescenta um
 * segundo condominio, um usuario so dele e outro dos dois.
 */

type Fixture = {
  second: Condominium;
  onlySecond: User;
  both: User;
};

async function staffRoleId(ctx: TestContext): Promise<string> {
  const role = await AppDataSource.manager
    .createQueryBuilder()
    .select('role')
    .from(Role, 'role')
    .where('role.tenantId = :tenantId', { tenantId: ctx.seed.tenantId })
    .andWhere('role.name = :roleName', { roleName: ROLE_STAFF })
    .getOneOrFail();
  return role.id;
}

async function seedSecondCondominium(ctx: TestContext): Promise<Fixture> {
  const manager = AppDataSource.manager;
  const roleId = await staffRoleId(ctx);
  const passwordHash = await hashPassword('Demo@1234');

  const second = await manager.save(
    manager.create(Condominium, {
      tenantId: ctx.seed.tenantId,
      name: 'Residencial Segundo Predio',
      status: 'ACTIVE',
      chargeDueDay: 10,
    }),
  );

  const [onlySecond, both] = await manager.save([
    manager.create(User, {
      tenantId: ctx.seed.tenantId,
      name: 'Zelador do Segundo',
      email: 'zelador.segundo@exemplo.com.br',
      passwordHash,
      status: 'ACTIVE',
      roleId,
    }),
    manager.create(User, {
      tenantId: ctx.seed.tenantId,
      name: 'Gerente dos Dois',
      email: 'gerente.dois@exemplo.com.br',
      passwordHash,
      status: 'ACTIVE',
      roleId,
    }),
  ]);

  const relation = () => manager.createQueryBuilder().relation(User, 'condominiums');
  await relation().of(onlySecond.id).add(second.id);
  await relation().of(both.id).add([ctx.seed.condominiumId, second.id]);

  return { second, onlySecond, both };
}

function emailsOf(body: { data: Array<{ email: string }> }): string[] {
  return body.data.map((user) => user.email);
}

describe('Filtro de condominio na listagem de usuarios', () => {
  let ctx: TestContext;
  let admin: AuthenticatedAgent;
  let sindico: AuthenticatedAgent;
  let fixture: Fixture;

  beforeAll(async () => {
    ctx = await setupTestContext();
    fixture = await seedSecondCondominium(ctx);
    admin = await login(ctx, 'admin@horizonte.com.br');
    sindico = await login(ctx, 'sindico@parqueflores.com.br');
  });

  afterAll(async () => {
    await teardownTestContext();
  });

  it('UT-FILTER-01: devolve os vinculados ao condominio e as contas globais', async () => {
    const response = await admin.get(`/users?perPage=200&condominiumId=${ctx.seed.condominiumId}`);

    expect(response.status).toBe(200);
    const emails = emailsOf(response.body);
    expect(emails).toEqual(
      expect.arrayContaining([
        'sindico@parqueflores.com.br',
        'portaria@parqueflores.com.br',
        'morador@parqueflores.com.br',
        fixture.both.email,
        // Sem vinculo: enxerga todos os condominios, inclusive este.
        'admin@horizonte.com.br',
      ]),
    );
    expect(emails).not.toContain(fixture.onlySecond.email);
    expect(response.body.meta.total).toBe(emails.length);
  });

  it('UT-FILTER-02: o outro condominio devolve a sua propria lista', async () => {
    const response = await admin.get(`/users?perPage=200&condominiumId=${fixture.second.id}`);

    expect(response.status).toBe(200);
    const emails = emailsOf(response.body);
    expect(emails).toEqual(
      expect.arrayContaining([
        fixture.onlySecond.email,
        fixture.both.email,
        'admin@horizonte.com.br',
      ]),
    );
    for (const email of [
      'sindico@parqueflores.com.br',
      'portaria@parqueflores.com.br',
      'morador@parqueflores.com.br',
    ]) {
      expect(emails).not.toContain(email);
    }
  });

  it('UT-FILTER-03: sem o filtro a lista continua com todo o tenant', async () => {
    const response = await admin.get('/users?perPage=200');

    expect(response.status).toBe(200);
    expect(emailsOf(response.body)).toEqual(
      expect.arrayContaining([
        'sindico@parqueflores.com.br',
        fixture.onlySecond.email,
        fixture.both.email,
        'admin@horizonte.com.br',
      ]),
    );
  });

  it('UT-FILTER-04: soma-se aos demais filtros', async () => {
    const roleId = await staffRoleId(ctx);
    const response = await admin.get(
      `/users?perPage=200&condominiumId=${ctx.seed.condominiumId}&roleId=${roleId}`,
    );

    expect(response.status).toBe(200);
    expect(emailsOf(response.body).sort()).toEqual(
      ['portaria@parqueflores.com.br', fixture.both.email].sort(),
    );
  });

  it('UT-FILTER-05: o escopo do ator continua valendo', async () => {
    // O sindico so administra o condominio seed: filtrar o segundo nao pode
    // revelar quem e so de la.
    const response = await sindico.get(`/users?perPage=200&condominiumId=${fixture.second.id}`);

    expect(response.status).toBe(200);
    const emails = emailsOf(response.body);
    expect(emails).not.toContain(fixture.onlySecond.email);
    expect(emails).toContain('admin@horizonte.com.br');
  });

  it('UT-FILTER-06: condominio inexistente devolve so as contas globais', async () => {
    const response = await admin.get(
      '/users?perPage=200&condominiumId=00000000-0000-4000-8000-000000000000',
    );

    expect(response.status).toBe(200);
    // As duas contas sem vinculo do seed: o administrador e o operador.
    expect(emailsOf(response.body).sort()).toEqual(
      ['admin@horizonte.com.br', 'super@condominio.app'].sort(),
    );
  });
});
