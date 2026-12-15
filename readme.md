# Carreras Tech Misiones

**Descubrí qué estudiar en tecnología en Misiones.**

Carreras Tech Misiones es un catálogo independiente de carreras de educación superior vinculadas con informática, tecnología e innovación en la provincia de Misiones, Argentina. La exploración principal es un feed vertical pensado para el teléfono, con búsqueda, filtros y fichas compartibles.

El sitio es estático: no gestiona inscripciones, no recibe datos de las instituciones y no consulta las fuentes en tiempo real. Cada registro indica de dónde sale la información, cuándo se revisó y cuánto falta confirmar.

## Vistas del sitio

![Página principal de Carreras Tech Misiones, con buscador, navegación y hero](docs/images/inicio.webp)

*Página principal: buscador por carrera, institución o ciudad y acceso al feed. El botón flotante azul de abajo a la izquierda es la implementación visible del widget de accesibilidad Sienna (ver «Herramientas de accesibilidad»).*

![Panel de filtros por área de conocimiento y tipo de formación](docs/images/filtros.webp)

*Filtros del feed por área, tipo de formación, gestión, modalidad, sede, inscripción y verificación.*

![Página de instituciones con el título «Quién dicta qué en Misiones»](docs/images/instituciones.webp)

*Directorio de instituciones, con sus sedes, la oferta registrada y las fuentes consultadas.*

![Página de metodología con el título «Cómo se construye este catálogo»](docs/images/metodologia.webp)

*Metodología: alcance, modelo, estados, fuentes, revisión y correcciones del catálogo.*

## Qué incluye

- **Carreras universitarias:** ingenierías, licenciaturas y títulos de pregrado.
- **Tecnicaturas superiores:** programación, sistemas, automatización, robótica, ciencia de datos, telecomunicaciones y áreas afines.
- **Profesorados:** formación docente vinculada con informática y tecnología.
- **Otras propuestas:** ciberseguridad, diseño digital, gestión tecnológica y disciplinas relacionadas.

La cobertura contempla instituciones públicas y privadas de toda la provincia, no solamente de Posadas.

Quedan fuera, por ahora, cursos cortos, talleres, bootcamps, capacitaciones informales, posgrados y oferta sin vínculo verificable con una institución de Misiones.

## Cómo se explora

- Feed vertical con scroll-snap nativo; Motion se usa para transiciones sutiles, sin carruseles.
- Búsqueda por carrera, institución, área o localidad.
- Filtros por área, tipo de formación, gestión, modalidad, sede, inscripción y verificación.
- Estado compartible en la URL (`?q=`, `area=`, `sede=`, `#c-…`).
- Fichas estáticas e indexables por carrera e institución.
- Página de metodología pública y fichas estáticas.

Sin JavaScript, todas las tarjetas siguen siendo visibles y navegables; búsqueda y filtros se ocultan y se explica el motivo. El aviso también permanece si el script no llega a inicializarse.

### Herramientas de accesibilidad

El sitio carga [Sienna Accessibility Widget](https://github.com/bennyluk/Sienna-Accessibility-Widget) de forma asíncrona desde jsDelivr, fijado en la versión `2.2.333` y con verificación de integridad. Es el botón flotante azul que se ve en la captura de la página principal, en la esquina inferior izquierda. Ofrece ajustes de lectura y contraste, ayudas visuales y controles para detener animaciones. Si el CDN no está disponible, el catálogo sigue siendo navegable; el widget complementa, pero no reemplaza, la accesibilidad estructural del sitio ni garantiza por sí solo el cumplimiento de WCAG.

## Modelo de datos

La información vive en JSON versionado y se valida en cada build con Zod y un script de integridad.

```text
src/data/
├─ careers/       # una carrera por archivo, con sus ofertas anidadas
├─ institutions/  # una institución por archivo
└─ locations.json # localidades y departamentos
```

Cuatro conceptos se mantienen separados:

- **Institución:** universidad, instituto u organismo responsable.
- **Unidad académica:** facultad o sede interna, cuando corresponde.
- **Carrera:** plan de estudios y título.
- **Oferta:** combinación de carrera, sede, modalidad y estado de inscripción.

Una carrera dictada en dos localidades es una sola ficha con dos ofertas. Dos instituciones con una carrera del mismo nombre son registros separados.

### Estados

Se usan tres ejes independientes:

| Eje | Valores |
|---|---|
| Verificación | `verificado`, `parcial`, `pendiente` |
| Oferta | `vigente`, `discontinuada` |
| Inscripción | `abierta`, `anunciada`, `sin-convocatoria`, `sin-datos` |

Una carrera vigente no implica inscripciones abiertas. Los registros pendientes o discontinuados quedan fuera del feed principal y llevan `noindex`.

## Tecnologías

| Tecnología | Uso |
|---|---|
| Astro 7 | Generación estática, rutas y content collections |
| CSS propio | Sistema de diseño con tokens y estilos por componente |
| JavaScript | Búsqueda, filtros, diálogo, scroll y estado de URL |
| Sienna Accessibility Widget 2.2.333 | Herramientas opcionales de accesibilidad, servidas desde jsDelivr |
| JSON + Zod | Datos y validación en build |
| Astro Fonts (local) | Bricolage Grotesque e Instrument Sans autohospedadas |
| Vercel | Despliegue estático |

No se usa React, Tailwind ni base de datos en esta etapa. Se pueden incorporar más adelante para favoritos, comparación o mapa.

## Desarrollo

Requiere Node.js 22 o superior.

```bash
npm install
npm run dev       # servidor local
npm run validate  # integridad de los datos
npm test          # búsqueda por oferta y vigencia de inscripciones
npm run build     # valida y genera dist/
npm run preview   # sirve la build
```

`npm run build` ejecuta la validación antes de Astro: si una referencia, un estado o una fecha no cumplen el esquema, el sitio no se genera.

### Estructura

```text
src/
├─ components/    # tarjeta del feed, filtros, fuentes, navegación
├─ data/          # catálogo en JSON
├─ layouts/       # shell, SEO y fuentes
├─ lib/           # constantes, join de datos, formato, tema
├─ pages/         # feed, carreras, instituciones, metodología
├─ scripts/       # comportamiento del feed
└─ styles/        # tokens y primitivas globales
scripts/
├─ migrate-markdown.mjs  # relevamiento inicial → JSON
└─ validate-data.mjs     # control de integridad
```

## Fuentes y revisión

El relevamiento inicial se realizó el 14 de diciembre de 2026 a partir de `carreras.md` e `instituciones.md`. Cada ficha conserva sus fuentes, su alcance y la fecha de revisión.

Las instituciones pueden modificar planes, modalidades o fechas de inscripción después de esa fecha. Antes de inscribirse, hay que verificar siempre la información en el sitio oficial enlazado.

Las fechas de apertura y cierre se registran por oferta solo cuando están confirmadas por una fuente oficial. En cada build, un cierre vencido pasa a “Sin convocatoria”; una inscripción abierta o anunciada sin fecha de cierre pasa a “Sin datos” si no se revisó en más de 30 días. Como el sitio es estático, el cambio se publica con el siguiente build y despliegue; conviene revisar y publicar el catálogo al menos cada 30 días.

Los criterios completos, la jerarquía de fuentes y los límites del relevamiento están en `/metodologia/`.

## Despliegue

El proyecto genera salida estática en `dist/`. En Vercel alcanza con importar el repositorio; el preset de Astro detecta el build. `vercel.json` agrega cabeceras básicas y caché para los assets con hash.

## Contribuciones

Se pueden proponer carreras, instituciones, correcciones, modalidades, fuentes oficiales y mejoras de diseño o accesibilidad. Toda corrección debe incluir una fuente verificable.

El formulario público de correcciones y la guía de contribución están en preparación.

## Licencia

- Código: [MIT](LICENSE).
- Datos del catálogo: [CC BY 4.0](DATA-LICENSE.md), con atribución a Carreras Tech Misiones y enlace a este sitio.
- Widget externo Sienna Accessibility Widget 2.2.333: [MIT](https://github.com/bennyluk/Sienna-Accessibility-Widget/blob/master/LICENSE); se carga desde jsDelivr y no se incluye en el repositorio.
- Nombres y marcas institucionales pertenecen a sus titulares. El sitio no usa logos institucionales ni fotografías de stock.
- Tipografías bajo SIL Open Font License.

## Proyecto independiente

Carreras Tech Misiones no representa a las instituciones mencionadas, no cobra por incluir carreras y no gestiona inscripciones. La inclusión de una carrera no es una recomendación ni una evaluación de calidad.

---

**Carreras Tech Misiones**
Tecnología, educación y oportunidades en un solo lugar.

Argentina · Misiones
