# Panel de admin: orígenes, Gitoryx y mejor presentación

Fecha: 2026-11-29. Estado: pendiente de revisión.

## Objetivo

Que `/admin/stats/` se lea de un vistazo, explique de dónde llega la gente y diga cuántas personas ven Gitoryx y cuántas pulsan sus enlaces.

## Panel

Cuatro pestañas. Los filtros actuales (periodo, ruta, país, no verificadas, comparar) siguen arriba y afectan a todas.

| Pestaña | Contenido |
| --- | --- |
| Resumen | Visitantes, visitas, sesiones y activos ahora, con cambio frente al periodo anterior; gráfica; páginas principales; % de visitas verificadas |
| Orígenes | Canales, tabla por origen y campañas |
| Gitoryx | Activos ahora, visitantes y visitas por idioma, clics por enlace, conversión y origen de quienes hacen clic |
| Audiencia | Países, dispositivos, navegadores, sistemas y mapa de horas |

La pestaña Gitoryx ignora el filtro de ruta, porque ya está limitada a sus páginas.

## Fechas

En gráficas y tooltips, en la zona horaria del navegador y el idioma del panel:

- Rango de 24 h: `29 nov, 15:00`.
- Rangos de días: `dom, 29 nov`.

Los rangos de días se siguen agrupando por día UTC. Se muestran como fecha de calendario, sin convertirlos de zona, para que no salten de día.

## Orígenes

- **Atribución:** cada sesión cuenta con el origen de su primera visita en el periodo. Así navegar dentro de la web no repite el origen.
- **Excluido:** `game4git.com` no es un origen; cuenta como Directo.
- **Agrupación:** variantes de un mismo buscador se unen (`cn.bing.com` con Bing, `safe.duckduckgo.com` con DuckDuckGo).
- **Canales:** Buscadores, IA (Gemini, ChatGPT, Perplexity, Claude, Copilot), Redes, Directo y Otras webs. `gemini.google.com` es IA, no Buscadores.
- **Tabla:** origen, canal, visitantes, visitas, % del total, cambio frente al periodo anterior y página de entrada más frecuente.
- **Campañas:** `utm_source`, `utm_medium` y `utm_campaign`.

La clasificación es una función pura, aplicada en el Worker, con tests. Los datos ya guardados no se modifican.

## Clics hacia Gitoryx

### Qué se mide

| Clave | Enlace |
| --- | --- |
| `download` | Botón de descarga |
| `pro` | Oferta Pro |
| `tutorials` | Tutoriales oficiales |

Cuentan el clic normal y el clic central. Los enlaces no cambian.

### Flujo

1. Al pulsar, la página envía `POST /api/analytics/click` con `{ target, path }` y `keepalive`.
2. El Worker acepta solo las tres claves, rutas que contengan `gitoryx` y peticiones del mismo origen. Cualquier otra cosa devuelve 400.
3. Se guarda en una tabla nueva, `analytics_clicks` (migración `0003`): `timestamp`, `visitor_id`, `session_id`, `path`, `target`.
4. Un fallo se ignora: nunca bloquea ni retrasa el enlace.

### Identidad del visitante

La visita se envía de forma diferida, y el propio clic puede ser la primera interacción. Si el servidor asigna el identificador, visita y clic podrían quedar con identificadores distintos. Por eso el navegador crea las cookies `analytics_visitor` y `analytics_session` (mismos nombres y duración) antes del primer envío, si no existen.

### Cifras

- **Clics:** total y personas únicas por enlace.
- **Verificado:** un clic cuenta como verificado si ese visitante tiene alguna visita verificada. Sigue el mismo interruptor que el resto del panel.
- **Conversión:** visitantes de Gitoryx con al menos un clic, dividido entre visitantes de Gitoryx. Con menos de 30 visitantes se muestra «pocos datos» junto al porcentaje.

## Código

- El Worker supera las 1100 líneas: las consultas nuevas van en módulos aparte (orígenes y Gitoryx).
- `AdminStats.tsx` tiene 850 líneas: cada pestaña pasa a su propio componente en `src/components/admin/stats/`.
- Textos nuevos en los cuatro idiomas.
- La política de privacidad menciona que se registran los clics a enlaces de Gitoryx.

## Pruebas

- Unitarias: clasificación de orígenes, formato de fechas y validación del endpoint de clics.
- Local con D1: migración, un clic real y las cifras en el panel.
- Navegador: las cuatro pestañas en escritorio y móvil.

## Despliegue

1. Aplicar la migración `0003` en la D1 de producción (con confirmación).
2. Desplegar. Incluye el arreglo pendiente de las salidas rápidas.

El panel debe seguir funcionando si la tabla de clics aún no existe.

## Límites

- Los clics solo cuentan desde el despliegue.
- De cada origen se guarda el dominio, no la búsqueda.
- «Activos ahora» significa una visita registrada en los últimos 5 minutos, no presencia real.
- El endpoint de clics no usa Turnstile ni limita la frecuencia: alguien podría inflarlo. Los clics verificados reducen ese ruido.
- No se sabe quién descarga o compra; eso depende de Gitoryx.

## Fuera de alcance

Exportar informes, alertas, otros eventos aparte de estos clics y limpieza automática de datos antiguos.
