import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/use-auth';
import { ApiError, type ApiErrorOption } from '@/lib/api';
import { AuthShell } from './components/auth-shell';

const loginSchema = z.object({
  email: z.string().min(1, 'Informe o e-mail.').email('E-mail inválido.'),
  password: z.string().min(1, 'Informe a senha.'),
  /**
   * So aparece quando o e-mail existe em mais de uma administradora. `null` e
   * o valor de um grupo de radio sem nada marcado.
   */
  tenantSlug: z.string().nullish(),
});

type LoginForm = z.infer<typeof loginSchema>;

/** O codigo do 409 em que o servidor pede a administradora (`auth.service.ts`). */
const TENANT_REQUIRED = 'TENANT_REQUIRED';

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  /**
   * As administradoras em que a senha conferiu. Ate a primeira resposta 409 o
   * login nao sabe que ha escolha a fazer, entao a pergunta so aparece ali.
   */
  const [tenantOptions, setTenantOptions] = useState<ApiErrorOption[] | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', tenantSlug: '' },
  });

  // A pergunta surge no meio do formulario depois do clique em Entrar: o foco
  // vai para ela, ou quem usa teclado e leitor de tela nao saberia que surgiu.
  useEffect(() => {
    if (tenantOptions) setFocus('tenantSlug');
  }, [tenantOptions, setFocus]);

  /** A lista vale para o e-mail e a senha que a geraram: mudou um, some. */
  const clearTenantChoice = () => {
    if (!tenantOptions) return;
    setTenantOptions(null);
    setValue('tenantSlug', '');
  };

  // Quem ja tem sessao nao ve o formulario.
  if (isAuthenticated) {
    const from = (location.state as { from?: string } | null)?.from ?? '/';
    return <Navigate to={from} replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    if (tenantOptions && !values.tenantSlug) {
      setError('tenantSlug', { message: 'Escolha a administradora.' });
      return;
    }
    try {
      await login(
        values.email,
        values.password,
        tenantOptions ? (values.tenantSlug ?? undefined) : undefined,
      );
      const from = (location.state as { from?: string } | null)?.from ?? '/';
      navigate(from, { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        // O mesmo e-mail e a mesma senha em mais de uma administradora: o
        // servidor manda as opcoes e o login pergunta em qual entrar. Antes
        // este erro era descartado e o clique em Entrar nao fazia nada.
        const choice = error.details?.find((detail) => detail.code === TENANT_REQUIRED);
        if (choice?.options?.length) {
          setTenantOptions(choice.options);
          setValue('tenantSlug', '');
          return;
        }

        // O backend devolve erro por campo em 422. Campo que esta tela nao tem
        // vira aviso geral: descartado, deixaria a pessoa sem resposta nenhuma.
        const fieldErrors = error.fieldErrors;
        const fields = Object.keys(fieldErrors);
        const onScreen = fields.filter((field) => field === 'email' || field === 'password');
        if (onScreen.length > 0) {
          onScreen.forEach((field) => setError(field, { message: fieldErrors[field] }));
          return;
        }
        setFormError(fields.length > 0 ? fieldErrors[fields[0]] : error.message);
        return;
      }
      setFormError('Não foi possível entrar. Tente novamente.');
    }
  });

  return (
    <AuthShell subtitle="Acesse para gerir seu condomínio.">
      <form onSubmit={onSubmit} noValidate className="app-surface space-y-4 p-6">
        <div className="space-y-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder="voce@condominio.com.br"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'email-error' : undefined}
            {...register('email', { onChange: clearTenantChoice })}
          />
          {errors.email ? (
            <p id="email-error" role="alert" className="text-sm text-destructive">
              {errors.email.message}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Senha</Label>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              className="pr-11"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'password-error' : undefined}
              {...register('password', { onChange: clearTenantChoice })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((current) => !current)}
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md text-muted-foreground transition-colors hover:text-foreground"
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {errors.password ? (
            <p id="password-error" role="alert" className="text-sm text-destructive">
              {errors.password.message}
            </p>
          ) : null}
        </div>

        {tenantOptions ? (
          <fieldset
            className="min-w-0 space-y-2"
            aria-describedby={errors.tenantSlug ? 'tenant-hint tenant-error' : 'tenant-hint'}
          >
            <legend className="text-sm font-medium">Administradora</legend>
            <p id="tenant-hint" className="text-sm text-muted-foreground">
              Este e-mail tem acesso a mais de uma administradora. Escolha em qual entrar.
            </p>
            {tenantOptions.map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-center gap-3 rounded-md border border-border p-3 text-sm hover:bg-muted/40 has-[:checked]:border-primary has-[:checked]:bg-primary/5"
              >
                <input
                  type="radio"
                  value={option.value}
                  aria-invalid={Boolean(errors.tenantSlug)}
                  {...register('tenantSlug')}
                />
                <span className="min-w-0 font-medium">{option.label}</span>
              </label>
            ))}
            {errors.tenantSlug ? (
              <p id="tenant-error" role="alert" className="text-sm text-destructive">
                {errors.tenantSlug.message}
              </p>
            ) : null}
          </fieldset>
        ) : null}

        {formError ? (
          <p
            role="alert"
            className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {formError}
          </p>
        ) : null}

        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Entrar
        </Button>

        {/*
          Até aqui a única saída para quem esquecia a senha era pedir a um
          administrador que a resetasse em /usuarios. As duas rotas de
          auto-atendimento existiam no servidor desde sempre e não tinham porta.
        */}
        <p className="text-center text-sm">
          <Link
            to="/esqueci-senha"
            className="font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            Esqueci minha senha
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
