import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import {
  PROFILES,
  openWhatsApp,
  sendContactEmail,
  whatsAppHref,
  type ContactChannel,
  type ContactDestinations,
} from '../contact';

/** As mesmas regras de `contactRequestSchema`, no backend. */
const contactSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(120, 'Use no máximo 120 caracteres.'),
  email: z
    .string()
    .trim()
    .min(1, 'Informe o e-mail.')
    .email('E-mail inválido.')
    .max(180, 'Use no máximo 180 caracteres.'),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || (/^[0-9()+\-\s]+$/.test(value) && value.length >= 8),
      'Telefone inválido.',
    )
    .refine((value) => value.length <= 20, 'Use no máximo 20 caracteres.')
    .optional(),
  profile: z.enum(PROFILES),
  consent: z.boolean().refine((value) => value, 'Marque para podermos falar com você.'),
  /** Isca para robôs: fica fora da tela, e gente nunca preenche. */
  website: z.string().optional(),
});

type ContactForm = z.infer<typeof contactSchema>;

const FORM_FIELDS = ['name', 'email', 'phone', 'profile', 'consent'] as const;

const DEFAULTS: ContactForm = {
  name: '',
  email: '',
  phone: '',
  profile: 'Síndico',
  consent: false,
  website: '',
};

const SENT_MESSAGE: Record<ContactChannel, string> = {
  email: 'Recebemos sua mensagem. Vamos responder no e-mail informado.',
  whatsapp: 'Abrimos o WhatsApp com a mensagem pronta. É só enviar.',
};

type Outcome = { kind: 'sent'; channel: ContactChannel } | { kind: 'error'; message: string };

/** O mesmo visual do `Input` do sistema, para o select nativo. */
const SELECT_CLASS =
  'flex h-10 w-full rounded-full border border-input bg-card px-3 py-2 text-sm transition-colors';

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

function intro(channels: ContactChannel[]): string {
  if (channels.length === 2) {
    return 'Preencha os campos e escolha: abrir o seu WhatsApp com a mensagem pronta ou enviar daqui mesmo, por e-mail.';
  }
  return channels[0] === 'whatsapp'
    ? 'Preencha os campos e abrimos o seu WhatsApp com a mensagem pronta.'
    : 'Preencha os campos e enviamos a sua mensagem daqui mesmo.';
}

/**
 * O "Quero conhecer": quatro campos e o consentimento.
 *
 * So e montado quando ha pelo menos um destino configurado (veja `contact.ts`).
 * Com os dois, o WhatsApp e a acao principal, por ser o canal que a maioria
 * responde mais rapido, e o e-mail fica como alternativa. O e-mail e enviado
 * pelo servidor: o visitante nao sai da pagina nem escolhe aplicativo.
 */
export function ContactSection({ destinations }: { destinations: ContactDestinations }) {
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [sending, setSending] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ContactForm>({
    resolver: zodResolver(contactSchema),
    defaultValues: DEFAULTS,
  });

  const channels: ContactChannel[] = [];
  if (destinations.whatsapp) channels.push('whatsapp');
  if (destinations.email) channels.push('email');
  const [primary, secondary] = channels;

  const sendByEmail = async (values: ContactForm) => {
    setSending(true);
    try {
      await sendContactEmail(values, values.website);
      reset(DEFAULTS);
      setOutcome({ kind: 'sent', channel: 'email' });
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldErrors = error.fieldErrors;
        const known = FORM_FIELDS.filter((field) => fieldErrors[field]);
        if (known.length > 0) {
          known.forEach((field) => setError(field, { message: fieldErrors[field] }));
          setOutcome(null);
          return;
        }
        setOutcome({ kind: 'error', message: error.message });
        return;
      }
      setOutcome({
        kind: 'error',
        message: 'Não foi possível enviar agora. Tente de novo em instantes.',
      });
    } finally {
      setSending(false);
    }
  };

  const submitTo = (channel: ContactChannel) =>
    handleSubmit(async (values) => {
      setOutcome(null);
      if (channel === 'email') {
        await sendByEmail(values);
        return;
      }
      openWhatsApp(whatsAppHref(destinations.whatsapp as string, values));
      setOutcome({ kind: 'sent', channel: 'whatsapp' });
    });

  const emailButton = (variant: 'default' | 'outline', type: 'submit' | 'button') => (
    <Button
      type={type}
      variant={variant}
      size="lg"
      className="w-full"
      loading={sending}
      onClick={type === 'button' ? submitTo('email') : undefined}
    >
      <Mail aria-hidden="true" />
      Enviar por e-mail
    </Button>
  );

  return (
    <section
      id="contato"
      aria-labelledby="contato-titulo"
      className="scroll-mt-20 border-t border-border py-16 sm:py-20"
    >
      <div className="container grid gap-10 lg:grid-cols-2 lg:items-start">
        <div className="max-w-xl">
          <span className="text-sm font-semibold text-primary">Quero conhecer</span>
          <h2 id="contato-titulo" className="mt-2 text-3xl font-bold tracking-tight text-balance">
            Quer ver funcionando no seu condomínio?
          </h2>
          <p className="mt-3 text-muted-foreground">
            {intro(channels)} Respondemos mostrando os módulos que fazem sentido para você.
          </p>
          <p className="mt-6 text-sm text-muted-foreground">
            Já é cliente?{' '}
            <Link
              to="/login"
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              Entre na sua conta
            </Link>
            .
          </p>
        </div>

        <form
          noValidate
          onSubmit={submitTo(primary)}
          aria-label="Quero conhecer"
          aria-busy={sending}
          className="app-surface space-y-4 p-6"
        >
          <div className="space-y-1.5">
            <Label htmlFor="contato-nome">Nome</Label>
            <Input
              id="contato-nome"
              autoComplete="name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'contato-nome-erro' : undefined}
              {...register('name')}
            />
            <FieldError id="contato-nome-erro" message={errors.name?.message} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="contato-email">E-mail</Label>
              <Input
                id="contato-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'contato-email-erro' : undefined}
                {...register('email')}
              />
              <FieldError id="contato-email-erro" message={errors.email?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contato-telefone">
                WhatsApp <span className="font-normal text-muted-foreground">(opcional)</span>
              </Label>
              <Input
                id="contato-telefone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'contato-telefone-erro' : undefined}
                {...register('phone')}
              />
              <FieldError id="contato-telefone-erro" message={errors.phone?.message} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="contato-perfil">Você é</Label>
            <select id="contato-perfil" className={SELECT_CLASS} {...register('profile')}>
              {PROFILES.map((profile) => (
                <option key={profile} value={profile}>
                  {profile}
                </option>
              ))}
            </select>
          </div>

          {/*
            A isca fica fora da tela, e nao escondida com `display: none`: robo
            que le o CSS pula campo invisivel. `tabIndex={-1}` tira o campo do
            caminho do teclado, e o `aria-hidden` o tira do leitor de tela.
          */}
          <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
            <label htmlFor="contato-site">Site (deixe em branco)</label>
            <input
              id="contato-site"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              {...register('website')}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-start gap-3">
              <Controller
                control={control}
                name="consent"
                render={({ field }) => (
                  <Checkbox
                    id="contato-consentimento"
                    className="mt-0.5"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                    onBlur={field.onBlur}
                    aria-invalid={Boolean(errors.consent)}
                    aria-describedby={errors.consent ? 'contato-consentimento-erro' : undefined}
                  />
                )}
              />
              <Label htmlFor="contato-consentimento" className="font-normal leading-snug">
                Concordo com o uso destes dados para que entrem em contato comigo sobre o sistema
                (LGPD).
              </Label>
            </div>
            <FieldError id="contato-consentimento-erro" message={errors.consent?.message} />
          </div>

          <div className={cn('grid gap-2', secondary && 'sm:grid-cols-2')}>
            {primary === 'whatsapp' ? (
              <Button type="submit" size="lg" className="w-full" disabled={sending}>
                <MessageCircle aria-hidden="true" />
                Enviar pelo WhatsApp
              </Button>
            ) : (
              emailButton('default', 'submit')
            )}
            {secondary ? emailButton('outline', 'button') : null}
          </div>

          {outcome?.kind === 'sent' ? (
            <p role="status" className="rounded-md bg-primary/10 px-3 py-2 text-sm text-primary">
              {SENT_MESSAGE[outcome.channel]}
            </p>
          ) : null}
          {outcome?.kind === 'error' ? (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {outcome.message}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
}
