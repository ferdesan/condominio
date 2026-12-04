import { Router, type RequestHandler } from 'express';
import { env } from '@/config/env';
import { authenticate } from '@/middlewares/auth.middleware';
import { authRateLimiter, signupRateLimiter } from '@/middlewares/rate-limit.middleware';
import { validate } from '@/middlewares/validate.middleware';
import { authController } from './auth.controller';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  refreshSchema,
  registerTenantSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from './auth.schema';

export const authRouter = Router();

/**
 * Desligado (`TENANT_SIGNUP_ENABLED=false`, o default), o cadastro segue
 * adiante como se a rota nao existisse (`next('route')`): quem nao esta logado
 * recebe o 401 do `authenticate`, e quem esta recebe o 404 do
 * `notFoundHandler` — o mesmo que qualquer caminho inexistente. Fica antes do
 * rate limit, para nem os cabecalhos dele denunciarem a rota. A variavel e lida
 * a cada requisicao, e nao na montagem, para os testes poderem alternar.
 */
const tenantSignupEnabled: RequestHandler = (_req, _res, next) => {
  if (env.TENANT_SIGNUP_ENABLED) {
    next();
    return;
  }
  next('route');
};

// Rotas publicas: protegidas por rate limit dedicado contra forca bruta.
authRouter.post('/login', authRateLimiter, validate({ body: loginSchema }), authController.login);
authRouter.post(
  '/register',
  tenantSignupEnabled,
  signupRateLimiter,
  validate({ body: registerTenantSchema }),
  authController.register,
);
authRouter.post(
  '/refresh',
  authRateLimiter,
  validate({ body: refreshSchema }),
  authController.refresh,
);
authRouter.post(
  '/forgot-password',
  authRateLimiter,
  validate({ body: forgotPasswordSchema }),
  authController.forgotPassword,
);
authRouter.post(
  '/reset-password',
  authRateLimiter,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword,
);
authRouter.post('/logout', authRateLimiter, authController.logout);

// Rotas autenticadas.
authRouter.get('/me', authenticate, authController.me);
authRouter.patch(
  '/me',
  authenticate,
  validate({ body: updateProfileSchema }),
  authController.updateProfile,
);
authRouter.post(
  '/change-password',
  authenticate,
  validate({ body: changePasswordSchema }),
  authController.changePassword,
);
authRouter.get('/sessions', authenticate, authController.sessions);
authRouter.post('/logout-all', authenticate, authController.logoutAll);
