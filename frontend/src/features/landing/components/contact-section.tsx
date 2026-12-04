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
import { cn } from '@/lib/utils';
import {
  PROFILES,
  mailtoHref,
  openContact,
  whatsAppHref,
  type ContactChannel,
  type ContactDestinations,
} from '../contact';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.'),
  email: z.string().trim().min(1, 'Informe o e-mail.').email('E-mail inválido.'),
  phone: z.string().trim().optional(),
  profile: z.enum(PROFILES),
  consent: z.boolean().refine((value) => value, 'Marque para podermos falar com você.'),
});

type ContactForm = z.infer<typeof contactSchema>;

const SENT_MESSAGE: Record<ContactChannel, string> = {
  email: 'Abrimos o seu programa de e-mail com a mensagem pronta. É só enviar.',
  whatsapp: 'Abrimos o WhatsApp com a mensagem pronta. É só enviar.',
};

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

/**
 * O "Quero conhecer": quatro campos e o consentimento.
 *
 * So e montado quando ha pelo menos um destino configurado (veja `contact.ts`).
 * Com os dois, o WhatsApp e a acao principal, por ser o canal que a maioria
 * responde mais rapido, e o e-mail fica como alternativa.
 */
export function ContactSection({ destinations }: { destinations: ContactDestinations }) {
  const [sentBy, setSentBy] = useState<ContactChannel | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactForm>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', phone: '', profile: 'Síndico', consent: false },
  });

  const channels: ContactChannel[] = [];
  if (destinations.whatsapp) channels.push('whatsapp');
  if (destinations.email) channels.push('email');
  const [primary, secondary] = channels;

  const submitTo = (channel: ContactChannel) =>
    handleSubmit((values) => {
      const href =
        channel === 'email'
          ? mailtoHref(destinations.email as string, values)
          : whatsAppHref(destinations.whatsapp as string, values);
      openContact(channel, href);
      setSentBy(channel);
    });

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
            Preencha os campos e abrimos o seu {primary === 'whatsapp' ? 'WhatsApp' : 'e-mail'} com
            a mensagem pronta. Respondemos mostrando os módulos que fazem sentido para você.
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
                {...register('phone')}
              />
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
            <Button type="submit" size="lg" className="w-full">
              {primary === 'whatsapp' ? (
                <MessageCircle aria-hidden="true" />
              ) : (
                <Mail aria-hidden="true" />
              )}
              {primary === 'whatsapp' ? 'Enviar pelo WhatsApp' : 'Enviar por e-mail'}
            </Button>
            {secondary ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                onClick={submitTo(secondary)}
              >
                <Mail aria-hidden="true" />
                Enviar por e-mail
              </Button>
            ) : null}
          </div>

          {sentBy ? (
            <p role="status" className="rounded-md bg-primary/10 px-3 py-2 text-sm text-primary">
              {SENT_MESSAGE[sentBy]}
            </p>
          ) : null}
        </form>
      </div>
    </section>
  );
}
