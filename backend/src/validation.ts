import type { Request } from 'express';
import { z } from 'zod';

/** Erro com mensagem que pode ir para a tela. */
export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'A data precisa estar no formato AAAA-MM-DD.')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
  }, 'Esta data não existe.');

const title = z.string({ error: 'Informe o título.' }).trim().min(1, 'Informe o título.').max(200, 'Use até 200 caracteres no título.');
const description = z.string().trim().max(2000, 'Use até 2.000 caracteres na descrição.');
const amount = (label: string, min: number) => z.number({ error: `${label} precisa ser um número.` }).min(min, `${label} precisa ser no mínimo ${min}.`).max(1e9);

export const taskCreate = z.object({
  title,
  description: description.default(''),
  due_date: day.nullable().default(null),
  priority: z.enum(['baixa', 'media', 'alta'], 'A prioridade é baixa, media ou alta.').default('media'),
});
export const taskUpdate = z.object({
  title: title.optional(),
  description: description.optional(),
  due_date: day.nullish(),
  priority: z.enum(['baixa', 'media', 'alta'], 'A prioridade é baixa, media ou alta.').optional(),
  /** Dia da conclusão no fuso de quem usa. null reabre a tarefa. */
  done_on: day.nullish(),
});

export const goalCreate = z.object({
  title,
  description: description.default(''),
  target_value: amount('O alvo', 0.01).default(100),
  current_value: amount('O valor atual', 0).default(0),
  unit: z.string().trim().max(30).default(''),
  deadline: day.nullable().default(null),
});
export const goalUpdate = z.object({
  title: title.optional(),
  description: description.optional(),
  target_value: amount('O alvo', 0.01).optional(),
  current_value: amount('O valor atual', 0).optional(),
  unit: z.string().trim().max(30).optional(),
  deadline: day.nullish(),
});

const frequency = z.enum(['daily', 'weekly'], 'A frequência é daily ou weekly.');
export const habitCreate = z.object({ title, description: description.default(''), frequency: frequency.default('daily') });
export const habitUpdate = z.object({ title: title.optional(), description: description.optional(), frequency: frequency.optional() });

export function idOf(req: Request) {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new HttpError(404, 'Registro não encontrado.');
  return id;
}
