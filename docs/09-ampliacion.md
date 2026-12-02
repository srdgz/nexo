# 9. Ampliación después del MVP

Funcionalidades acordadas el 13/11/2026, tras cerrar el MVP (Fases 0–5 y Ajustes). Cada fase termina con sus pruebas y un commit por funcionalidad (D-22).

## Orden de las fases

| Fase | Contenido                                                                                             | Por qué en este orden                                                                              |
| ---- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 6    | Tema claro/oscuro y accesibilidad (WCAG 2.2 AA)                                                       | Cambia los tokens de color: todo lo que se construya después ya nace con los dos temas y accesible |
| 7    | Foto de perfil con Cloudinary                                                                         | Pequeña y aislada; estrena el patrón «Edge Function que firma, el navegador sube»                  |
| 8    | Exportar e importar: CSV de movimientos y `.ics` del calendario                                       | Solo frontend sobre los puertos existentes                                                         |
| 9    | Supabase Realtime                                                                                     | Necesita que los servicios ya recarguen por versión (patrón de las Fases 3–4)                      |
| 10   | Asistente de IA: capa de herramientas común, alta en lenguaje natural (A) y chat con herramientas (C) | Reutiliza los casos de uso de finanzas y organización                                              |
| 11   | PWA y notificaciones push                                                                             | Los recordatorios usan tareas, eventos y presupuestos ya cerrados                                  |
| 12   | Calidad y despliegue: Playwright, Storybook y Vercel                                                  | Las pruebas E2E y Storybook cubren la app ya completa                                              |

## Decisiones

| #    | Tema              | Decisión                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Motivo                                                                              |
| ---- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| D-25 | Tema              | Tres opciones en Preferencias: **Sistema** (por defecto), Claro y Oscuro. Se guarda en `localStorage` (`nexo.theme`) y en `profiles.theme`; se aplica con `data-theme` en `<html>` antes de que arranque Angular para evitar el parpadeo. Sustituye a D-08                                                                                                                                                                                                                                                                                                                                                                                                                                              | Respeta `prefers-color-scheme` y sigue al usuario entre dispositivos                |
| D-26 | Tokens semánticos | Los componentes solo usan tokens semánticos (`--nx-bg`, `--nx-primary`, `--nx-inverse`, `--nx-accent`…); la paleta (`--nx-navy-900`, `--nx-sage-500`…) solo se usa dentro de `_tokens.scss`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Un tema nuevo es redefinir tokens, no tocar componentes                             |
| D-27 | Accesibilidad     | Objetivo **WCAG 2.2 AA**: contraste 4,5:1 en texto y 3:1 en controles y gráficos en los dos temas, foco visible, objetivos táctiles de 24 px como mínimo, `prefers-reduced-motion`, enlace «Saltar al contenido», anuncios de toasts con `aria-live`. Se comprueba con axe-core en las pruebas                                                                                                                                                                                                                                                                                                                                                                                                          | Requisito habitual en ofertas y en el sector público (EAA en vigor desde 2025)      |
| D-28 | Foto de perfil    | Cloudinary con **subida firmada**: la Edge Function `avatar` firma la subida (`POST`) y borra la imagen (`DELETE`) con el secreto de la API; el navegador sube directamente a Cloudinary con `public_id` fijo `nexo/avatars/<id de usuario>` y se guarda `profiles.avatar_url`. Si el usuario entra con Google y no ha elegido foto, se usa la de Google. `delete-account` borra también la imagen. En demo la imagen se recorta en el navegador y vive en `sessionStorage`                                                                                                                                                                                                                             | El secreto nunca llega al navegador y la imagen no pasa por Supabase                |
| D-29 | Exportar/importar | CSV con separador `;`, UTF-8 con BOM y cabeceras en el idioma activo (abre bien en Excel en español); exporta el mes y los filtros que se ven. La importación muestra una vista previa con errores por fila y solo guarda las filas válidas. Calendario: exportar todo a `.ics` (RFC 5545) e importar de un `.ics` sin duplicar los eventos que ya existen                                                                                                                                                                                                                                                                                                                                              | Formatos que el usuario ya puede abrir en Excel, Google Calendar o Apple Calendar   |
| D-30 | Realtime          | Supabase Realtime (`postgres_changes`) sobre movimientos, presupuestos, categorías, tareas y eventos, filtrado por `user_id`. Un cambio sube la `version` del servicio afectado y las vistas con `resource()` se recargan. En demo, `BroadcastChannel` entre pestañas                                                                                                                                                                                                                                                                                                                                                                                                                                   | Varias pestañas o dispositivos siempre ven lo mismo, sin código nuevo en las vistas |
| D-31 | IA                | Capa común de **herramientas** (`core/assistant`): cada feature registra sus herramientas (nombre, esquema JSON, caso de uso). La usan el alta en lenguaje natural y el chat. El modelo es **Google Gemini** (nivel gratuito, `gemini-3.6-flash` por defecto, cambiable con el secreto `GEMINI_MODEL`) y se llama desde la Edge Function `assistant` con `GEMINI_API_KEY` como secreto de Supabase; el bucle de herramientas corre en el navegador con la sesión del usuario (RLS) y las herramientas que escriben datos piden confirmación en la UI. En demo, un adaptador con respuestas guionizadas. En el nivel gratuito Google puede usar los datos para mejorar sus productos: la página lo avisa | Mismos casos de uso para la UI, el asistente y, en el futuro, un servidor MCP       |
| D-32 | PWA y push        | Service worker de Angular, instalable, con caché del shell. Web Push con claves VAPID: suscripciones en `push_subscriptions`, envío desde una Edge Function programada con `pg_cron` (tareas que vencen, eventos próximos, presupuesto al 80 %). Preferencias de aviso en Ajustes                                                                                                                                                                                                                                                                                                                                                                                                                       | Recordatorios útiles sin app nativa                                                 |
| D-33 | Calidad           | Playwright con los tres anchos de D-16 contra el modo demo (sin backend), axe-core en cada página; Storybook para `shared/ui` y `shared/charts`. Sentry se descartó: la app no envía errores a ningún servicio externo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Las E2E no dependen de Supabase y ningún dato sale a terceros                       |

## Lo que necesito de ti en cada fase

| Fase | Qué hacer tú                                                                                                                       |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 6    | Aplicar la migración de `profiles.theme` en el SQL Editor                                                                          |
| 7    | Guardar `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` como secretos de Supabase y desplegar la función   |
| 9    | Aplicar la migración `20261113150000_realtime.sql` en el SQL Editor                                                                |
| 10   | Crear una clave en Google AI Studio, guardarla como secreto `GEMINI_API_KEY` y desplegar la función `assistant`                    |
| 11   | Aplicar la migración de notificaciones, guardar las claves VAPID y el secreto del cron, desplegar `push` y programarla (ver abajo) |

## Puesta en marcha de las notificaciones (Fase 11)

1. Aplicar `supabase/migrations/20261126090000_push_notifications.sql` en el SQL Editor.
2. Generar las claves VAPID en local: `npx web-push generate-vapid-keys`.
3. Guardar como secretos de las Edge Functions: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `PUSH_CRON_SECRET` (una cadena aleatoria larga). Opcional: `VAPID_SUBJECT` (`mailto:` o URL; por defecto la de Vercel).
4. Desplegar la función `push` con «Verify JWT» desactivado (comprueba ella misma el usuario o el secreto del cron).
5. En Database → Extensions, activar `pg_cron` y `pg_net`.
6. En el SQL Editor, guardar la URL y el secreto en Vault y programar la llamada:

```sql
select vault.create_secret('https://<ref>.supabase.co', 'nexo_project_url');
select vault.create_secret('<el mismo PUSH_CRON_SECRET>', 'nexo_push_cron_secret');

select cron.schedule(
  'nexo-push-reminders',
  '*/15 * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'nexo_project_url')
      || '/functions/v1/push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (
        select decrypted_secret from vault.decrypted_secrets where name = 'nexo_push_cron_secret'
      )
    ),
    body := '{}'::jsonb
  );
  $$
);
```

Para comprobarlo: activar los avisos en Preferencias y pulsar «Enviar aviso de prueba». El navegador integrado de algunos editores no admite service workers; hay que probarlo en Chrome, Edge, Firefox o la app instalada.

## Calidad (Fase 12)

- **E2E:** `pnpm test:e2e` arranca `ng serve` y recorre el modo demo en Playwright a 375, 768 y 1280 px. Cada página se revisa con axe-core (WCAG 2.2 AA) en los dos temas y se comprueba que no hay scroll horizontal; los flujos cubren registrar un gasto, crear y completar una tarea, el alta con el asistente, el cambio de idioma y la demo compartida entre pestañas. En CI va en su propio job.
- **Storybook:** `pnpm storybook` (puerto 6006) y `pnpm build-storybook` (también en CI). Historias de `shared/ui` y `shared/charts` con selector de tema en la barra y el addon de accesibilidad en modo error.
