import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { ApiError, apiPost } from '@/lib/api';
import { ThemeProvider } from '@/providers/theme-provider';
import { createUser, renderWithProviders, screen, within } from '@/test/render';
import { LandingPage, SIGN_IN_LABEL } from './landing-page';

// O duble fica so na camada de transporte (ADR-010); `ApiError` continua real.
vi.mock('@/lib/api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/api')>('@/lib/api');
  return { ...actual, apiPost: vi.fn() };
});

const mockPost = vi.mocked(apiPost);

function renderLanding() {
  return renderWithProviders(
    <ThemeProvider>
      <LandingPage />
    </ThemeProvider>,
    { user: null },
  );
}

let openSpy: MockInstance<typeof window.open>;

beforeEach(() => {
  localStorage.clear();
  mockPost.mockReset();
  mockPost.mockResolvedValue({ message: 'Recebemos sua mensagem.' } as never);
  vi.stubEnv('VITE_CONTACT_EMAIL', '');
  vi.stubEnv('VITE_CONTACT_WHATSAPP', '');
  openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
});

afterEach(() => {
  vi.unstubAllEnvs();
  openSpy.mockRestore();
});

describe('LandingPage', () => {
  it('o icone de usuario no topo leva ao login, so com o icone', () => {
    renderLanding();

    const header = screen.getByRole('banner');
    const signIn = within(header).getByRole('link', { name: SIGN_IN_LABEL });

    expect(signIn).toHaveAttribute('href', '/login');
    // So o icone: nenhum texto visivel dentro do link, o nome vem do aria-label.
    expect(signIn.textContent?.trim()).toBe('');
  });

  it('"Já sou cliente" tambem leva ao login', () => {
    renderLanding();

    expect(screen.getByRole('link', { name: 'Já sou cliente' })).toHaveAttribute('href', '/login');
  });

  it('mostra a proposta e as seções, todas alcancáveis pelo cabeçalho', () => {
    renderLanding();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'O condomínio inteiro, organizado em um só lugar.',
      }),
    ).toBeInTheDocument();

    const nav = screen.getByRole('navigation', { name: 'Seções da página' });
    for (const [label, id] of [
      ['Para quem', 'para-quem'],
      ['Funcionalidades', 'funcionalidades'],
      ['Segurança', 'seguranca'],
      ['App', 'app'],
      ['Dúvidas', 'duvidas'],
    ] as const) {
      expect(within(nav).getByRole('link', { name: label })).toHaveAttribute('href', `#${id}`);
      expect(document.getElementById(id), id).toBeInTheDocument();
    }
  });

  it('fala com os quatro perfis do sistema', () => {
    renderLanding();

    const section = screen.getByRole('region', { name: 'Cada pessoa vê o que precisa.' });
    for (const role of ['Administradora', 'Síndico', 'Equipe e portaria', 'Morador']) {
      expect(within(section).getByText(role)).toBeInTheDocument();
    }
  });

  it('o rodapé leva ao login e a recuperação de senha', () => {
    renderLanding();

    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login');
    expect(within(footer).getByRole('link', { name: 'Esqueci minha senha' })).toHaveAttribute(
      'href',
      '/esqueci-senha',
    );
  });

  it('o menu do celular abre e fecha', async () => {
    const user = createUser();
    renderLanding();

    const toggle = screen.getByRole('button', { name: 'Abrir menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggle);
    expect(screen.getByRole('button', { name: 'Fechar menu' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    const menus = screen.getAllByRole('navigation', { name: 'Seções da página' });
    expect(menus).toHaveLength(2);

    // Escolher uma seção fecha o menu.
    await user.click(within(menus[1]).getByRole('link', { name: 'Funcionalidades' }));
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toBeInTheDocument();
  });
});

async function fillRequired(user: ReturnType<typeof createUser>) {
  await user.type(screen.getByLabelText('Nome'), 'Ana Souza');
  await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
  await user.click(screen.getByRole('checkbox'));
}

describe('LandingPage — contato "Quero conhecer"', () => {
  it('sem destino configurado não mostra o formulário nem o botão', () => {
    renderLanding();

    expect(screen.queryByRole('link', { name: 'Quero conhecer' })).not.toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Quero conhecer' })).not.toBeInTheDocument();
  });

  it('com e-mail configurado, o botão leva ao formulário', () => {
    vi.stubEnv('VITE_CONTACT_EMAIL', 'contato@exemplo.com');
    renderLanding();

    expect(screen.getByRole('link', { name: 'Quero conhecer' })).toHaveAttribute(
      'href',
      '#contato',
    );
    expect(screen.getByRole('form', { name: 'Quero conhecer' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar por e-mail' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Enviar pelo WhatsApp' })).not.toBeInTheDocument();
  });

  it('não abre nada enquanto faltam os campos obrigatorios e o consentimento', async () => {
    vi.stubEnv('VITE_CONTACT_EMAIL', 'contato@exemplo.com');
    const user = createUser();
    renderLanding();

    await user.click(screen.getByRole('button', { name: 'Enviar por e-mail' }));

    expect(await screen.findByText('Informe seu nome.')).toBeInTheDocument();
    expect(screen.getByText('Informe o e-mail.')).toBeInTheDocument();
    expect(screen.getByText('Marque para podermos falar com você.')).toBeInTheDocument();
    expect(openSpy).not.toHaveBeenCalled();
    expect(mockPost).not.toHaveBeenCalled();
  });

  it('o e-mail é enviado pelo servidor, sem abrir aplicativo nenhum', async () => {
    vi.stubEnv('VITE_CONTACT_EMAIL', 'contato@exemplo.com');
    const user = createUser();
    renderLanding();

    await fillRequired(user);
    await user.selectOptions(screen.getByLabelText('Você é'), 'Administradora');
    await user.click(screen.getByRole('button', { name: 'Enviar por e-mail' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Recebemos sua mensagem. Vamos responder no e-mail informado.',
    );
    expect(openSpy).not.toHaveBeenCalled();
    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockPost).toHaveBeenCalledWith(
      '/public/contact',
      expect.objectContaining({
        name: 'Ana Souza',
        email: 'ana@exemplo.com',
        profile: 'Administradora',
        consent: true,
      }),
    );
    // Enviado, o formulario volta ao inicio: um segundo clique nao duplica.
    expect(screen.getByLabelText('Nome')).toHaveValue('');
  });

  it('se o servidor não conseguir enviar, diz o que fazer', async () => {
    vi.stubEnv('VITE_CONTACT_EMAIL', 'contato@exemplo.com');
    mockPost.mockRejectedValue(
      new ApiError(
        'O envio por e-mail esta indisponivel no momento. Tente pelo WhatsApp.',
        503,
        'CONTACT_UNAVAILABLE',
      ),
    );
    const user = createUser();
    renderLanding();

    await fillRequired(user);
    await user.click(screen.getByRole('button', { name: 'Enviar por e-mail' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Tente pelo WhatsApp.');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    // O que foi digitado continua la para tentar de novo.
    expect(screen.getByLabelText('Nome')).toHaveValue('Ana Souza');
  });

  it('erro de campo devolvido pelo servidor aparece no campo', async () => {
    vi.stubEnv('VITE_CONTACT_EMAIL', 'contato@exemplo.com');
    mockPost.mockRejectedValue(
      new ApiError('Falha na validacao dos dados enviados.', 422, 'VALIDATION_ERROR', [
        { field: 'email', message: 'E-mail invalido.' },
      ]),
    );
    const user = createUser();
    renderLanding();

    await fillRequired(user);
    await user.click(screen.getByRole('button', { name: 'Enviar por e-mail' }));

    expect(await screen.findByText('E-mail invalido.')).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true');
  });

  it('telefone com letras não é enviado', async () => {
    vi.stubEnv('VITE_CONTACT_EMAIL', 'contato@exemplo.com');
    const user = createUser();
    renderLanding();

    await fillRequired(user);
    await user.type(screen.getByLabelText(/WhatsApp/), 'abc');
    await user.click(screen.getByRole('button', { name: 'Enviar por e-mail' }));

    expect(await screen.findByText('Telefone inválido.')).toBeInTheDocument();
    expect(mockPost).not.toHaveBeenCalled();
  });

  it('com os dois canais, o WhatsApp e a ação principal e o e-mail a alternativa', async () => {
    vi.stubEnv('VITE_CONTACT_EMAIL', 'contato@exemplo.com');
    vi.stubEnv('VITE_CONTACT_WHATSAPP', '5548999990000');
    const user = createUser();
    renderLanding();

    const form = screen.getByRole('form', { name: 'Quero conhecer' });
    const [primary, secondary] = within(form).getAllByRole('button', { name: /^Enviar/ });
    expect(primary).toHaveAccessibleName('Enviar pelo WhatsApp');
    expect(primary).toHaveAttribute('type', 'submit');
    expect(secondary).toHaveAccessibleName('Enviar por e-mail');

    await user.type(screen.getByLabelText('Nome'), 'Ana Souza');
    await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com');
    await user.click(screen.getByRole('checkbox'));
    await user.click(primary);

    expect(openSpy).toHaveBeenCalledTimes(1);
    const [href, target, features] = openSpy.mock.calls[0];
    expect(String(href)).toMatch(/^https:\/\/wa\.me\/5548999990000\?text=/);
    expect(target).toBe('_blank');
    expect(features).toContain('noopener');
  });
});
