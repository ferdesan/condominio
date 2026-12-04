import { z } from 'zod';
import { emailSchema, phoneSchema } from '@/shared/dto/common.schema';

/** Os mesmos perfis do formulario da tela de abertura (`frontend/src/features/landing/contact.ts`). */
export const CONTACT_PROFILES = ['Administradora', 'Síndico', 'Morador', 'Outro'] as const;

/** Sem quebra de linha nem caractere de controle: o nome vai para o assunto do e-mail. */
const singleLine = /^[^\p{Cc}]*$/u;

export const contactRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe seu nome.')
    .max(120, 'Use no maximo 120 caracteres.')
    .regex(singleLine, 'Nome invalido.'),
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .transform((value) => value || undefined)
    .pipe(phoneSchema.optional())
    .optional(),
  profile: z.enum(CONTACT_PROFILES),
  consent: z.literal(true, {
    errorMap: () => ({ message: 'Marque para podermos falar com voce.' }),
  }),
  /**
   * Isca para robos: o campo existe no formulario, escondido de quem usa a
   * tela. Quem preenche nao e gente, e recebe a mesma resposta de sucesso sem
   * que nada seja enviado — um erro ensinaria o robo a pular o campo.
   */
  website: z.string().max(500).optional(),
});

export type ContactRequestDTO = z.infer<typeof contactRequestSchema>;
