import { Router, type NextFunction, type Request, type Response } from 'express';
import { contactRateLimiter } from '@/middlewares/rate-limit.middleware';
import { validate } from '@/middlewares/validate.middleware';
import { accepted } from '@/shared/http/api-response';
import { contactRequestSchema, type ContactRequestDTO } from './contact.schema';
import { contactService } from './contact.service';

export const contactRouter = Router();

/** Publico: e o formulario "Quero conhecer" de quem ainda nao tem conta. */
contactRouter.post(
  '/',
  contactRateLimiter,
  validate({ body: contactRequestSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await contactService.send(req.body as ContactRequestDTO);
      accepted(res, { message: 'Recebemos sua mensagem. Vamos responder no e-mail informado.' });
    } catch (error) {
      next(error);
    }
  },
);
