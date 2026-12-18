# Investigación de carreras tech en Misiones — 17/12/2026

## Actualización del estado real — 18/12/2026

Verificación puntual contra fuentes oficiales de las instituciones:

| Institución / carrera | Estado real comprobado | Acción aplicada |
|---|---|---|
| ISPM Nº 1 — Tecnicatura Superior en Periodismo Digital y Comunicación Institucional | Confirmada en el sitio oficial del instituto: 3 años, modalidad híbrida y preinscripción disponible. | Publicada y marcada como verificada. |
| Comercio Nº 2 — Tecnicatura Superior en Diseño Gráfico y Publicitario | Confirmada en la ficha institucional oficial de DES Misiones. | Publicada y marcada como verificada. |
| Comercio Nº 2 — Comercialización y Marketing | No aparece en la ficha oficial de DES Misiones ni en el listado institucional encontrado. | Sigue pendiente. |
| Comercio Nº 5 — Comercialización y Marketing | La ficha oficial de DES Misiones solo muestra Despachante de Aduana. | Sigue pendiente. |
| Colegio Moussy — Comercialización y Marketing | La ficha oficial de DES Misiones solo muestra Bromatología, Economía Social y Gestión Ambiental. | Sigue pendiente. |
| San Agustín — Profesorado de Educación Secundaria en Informática | No figura en la oferta superior y universitaria 2027 de OFUNIM Apóstoles. | Marcada como discontinuada. |
| IPET 1308 — Profesorado de Educación Secundaria en Informática | Confirmada en el sitio histórico del instituto, pero muestra inscripción 2023 y no una convocatoria 2027. | Sigue pendiente de vigencia. |
| Instituto Técnico Urugua-í — Técnico Superior en Análisis de Sistemas Informáticos | No hay ficha institucional oficial activa confirmada en DES Misiones; la fuente existente es un repositorio tercero. | Sigue pendiente. |
| Silicon Misiones — Tecnicatura Universitaria en Mecatrónica | La página oficial corresponde a 2023 y no anuncia una cohorte actual. | Se mantiene fuera del feed como discontinuada/no confirmada. |
| UGD — Tecnicatura Universitaria en Robótica y Automatización Industrial | Solo consta un lanzamiento de 2020; no aparece en la oferta 2026/2027 vigente. | Se mantiene fuera del feed como discontinuada/no confirmada. |

Nueva investigación de oferta de educación superior tecnológica en la provincia de Misiones, hecha por fuera del catálogo vigente (58 carreras en 36 instituciones de `main` @ `366f7c7`; 53 publicadas y 55 ofertas en el feed) para detectar carreras **no registradas**.

## Alcance y método

- **Niveles:** solo **pregrado** (tecnicaturas superiores y universitarias, analista) y **grado** (ingenierías, licenciaturas, profesorados y ciclos de complementación). Fuera: posgrados, diplomaturas, cursos, bootcamps, formación profesional inicial y trayectos infantiles/juveniles.
- **Territorio:** dictado en sede de Misiones, o virtual de institución con sede central en Misiones. Virtual de institución con sede central fuera de la provincia (aunque tenga centro de apoyo en Posadas) = descartado y listado aparte.
- **Categorías usadas** (las del sitio en `src/lib/constants.js`): áreas `informatica`, `programacion`, `sistemas`, `ingenieria-informatica`, `datos-ia`, `ciberseguridad`, `telecomunicaciones`, `robotica-automatizacion`, `electronica`, `electromecanica`, `mecatronica`, `redes`, `diseno-digital`, `tecnologia-educativa`, `gestion-tecnologia`, `otro`; y tipos `tecnicatura-superior`, `tecnicatura-universitaria`, `analista`, `profesorado`, `licenciatura`, `ingenieria`, `ciclo-complementacion`.
- **Fuentes:** ofertas activas del portal público SIGI-DES (consulta 17/12/2026: 118 ofertas activas con cupo), listados oficiales SPEPM (Tecnicaturas Superiores y Superior Docente), catálogo y fichas UNaM, y sitio oficial vigente de cada institución. Un registro en SPEPM/DES **no** alcanza: se exige evidencia de vigencia 2026/2027 en la institución o en el sistema de inscripciones. Cada afirmación abajo linkea a la fuente consultada.

## Resumen

| Grupo | Carreras | Instituciones nuevas |
|---|---|---|
| **A. Confirmadas núcleo** (área del sitio + vigencia oficial) | **22** | **10** |
| B. Confirmadas, frontera de área o de vigencia | 21 | 7 (+ISTU, ya creada) |
| C. Solo registro histórico, vigencia no confirmada | 12 grupos | — |

Si se cargara el Grupo A: **80 carreras en 46 instituciones** registradas (desde 58/36). Las Grupo B llevarían el total a ~101 carreras.

Cobertura por área tras el Grupo A: `datos-ia` 2→4, `programacion` 3→6, `sistemas` 16→22, `tecnologia-educativa` 8→10, `electromecanica` 1→4, `electronica` 2→3, `robotica-automatizacion` 7→9, `diseno-digital` 4→7.

---

## Grupo A — Confirmadas núcleo (22)

Vigencia oficial 2026/27 y encuadre directo en un área del sitio.

### Públicas (SIGI-DES, oferta activa)

| # | Institución | Carrera | Formación | Área |
|---|---|---|---|---|
| 1 | EPET Nº 5 (Apóstoles) | Tecnicatura Superior en Diseño y Montaje de Instalaciones Electromecánicas | tecnicatura-superior | `electromecanica` |
| 2 | EPET Nº 7 (Jardín América) | Tecnicatura Superior en Diseño y Montaje de Instalaciones Electromecánicas | tecnicatura-superior | `electromecanica` |
| 3 | Instituto Superior Puerto Esperanza | Tecnicatura Superior en Diseño y Montaje de Instalaciones Electromecánicas | tecnicatura-superior | `electromecanica` |

Fuente: portal de preinscripción DES — https://inscripciones.sigi-des.com.ar/ (las tres figuran activas con cupo; el catálogo solo registra Automatización y Robótica en EPET 5/7 y en Puerto Esperanza).

### Privadas con sitio oficial vigente

| # | Institución | Carrera | Formación | Área |
|---|---|---|---|---|
| 4 | Instituto Superior Roque González (Posadas) | Técnico Superior en Desarrollo de Software | tecnicatura-superior | `programacion` |
| 5 | Instituto Superior Roque González (Posadas) | Profesorado de Educación Tecnológica | profesorado | `tecnologia-educativa` |
| 6 | Instituto Superior Colegio del Carmen (Posadas) | Tecnicatura Superior en Ciencia de Datos e Inteligencia Artificial | tecnicatura-superior | `datos-ia` |
| 7 | Instituto Superior Andrés Guacurarí (Posadas) | Técnico Superior en Automatización y Robótica | tecnicatura-superior | `robotica-automatizacion` |
| 8 | CESMI (Eldorado) | Analista de Sistemas | tecnicatura-superior | `sistemas` |
| 9 | Instituto Superior Adventista de Misiones (Leandro N. Alem) | Técnico Superior Analista en Sistemas | tecnicatura-superior | `sistemas` |
| 10 | IAES Puerto Iguazú | Técnico Superior en Analista de Sistemas de Computación | tecnicatura-superior | `sistemas` |
| 11 | IAES Puerto Rico (cód. 1114) | Técnico Superior Analista de Sistemas de Computación | tecnicatura-superior | `sistemas` |
| 12 | Fundación Lacademia (Posadas) | Técnico Superior Analista Programador Web (2 años) | tecnicatura-superior | `programacion` |
| 13 | Instituto Superior Espíritu Santo (Posadas y Apóstoles) | Tecnicatura Superior en Desarrollo de Aplicaciones (Apps) y Páginas Webs | tecnicatura-superior | `programacion` |
| 14 | Instituto Politécnico San Arnoldo Janssen (Posadas) | Técnico Superior en Electricidad Industrial | tecnicatura-superior | `electronica` |
| 15 | Instituto Superior de Informática (Puerto Piray) | Tecnicatura Superior en Analista de Sistemas de Computación | tecnicatura-superior | `sistemas` |
| 16 | Instituto Superior Escuela de Robótica e Inglés (San Vicente) | Técnico Superior en Automatización y Robótica | tecnicatura-superior | `robotica-automatizacion` |
| 17 | Instituto de Estudios Superiores Argentino, IESA (Posadas) | Tecnicatura Superior en Análisis de Sistemas | tecnicatura-superior | `sistemas` |
| 18 | IESA (Posadas) | Tecnicatura Superior en Diseño Gráfico Digital | tecnicatura-superior | `diseno-digital` |

Fuentes: Roque González https://roquegonzalez.com.ar/nivel-superior · Colegio del Carmen, cohortes 2025/26 e inscripciones abiertas (listado SPEPM + folleto de inscripción 2026) https://spepm.misiones.gob.ar/index.php/tecnicaturas-superiores · Andrés Guacurarí https://andresguacurari.edu.ar/tecnico-superior-en-automatizacion-y-robotica/ · CESMI https://cesmiedu.ar/analista-sistemas.php · ISAM https://isam.educacionadventista.com/about · IAES Puerto Iguazú https://argentinoamericano.com/iaes · IAES Puerto Rico https://iaes.edu.ar/ · Lacademia https://lacademiateprepara.com/carreras · ISES https://itesposadas.edu.ar/tecnicatura-superior-en-desarrollo-de-aplicacionesapp-y-paginas-webs/ · IPSAJ (preinscripción 2026, 3 carreras) https://califcolegios.com.ar/ipsajsup/preinscripcion/ · ISIPP Puerto Piray https://isipp.com.ar/sistemas · Escuela de Robótica e Inglés https://escuelaroboticaeingles.edu.ar/ (+nota de rectora, Canal 12, nov-2025) · IESA https://iesaeducativo.com/carreras/tecnicaturas

Notas: #10 y #11 son listados SPEPM distintos (códigos 0914 y 1114); si resultara una misma fundación con dos sedes, contar 1 institución con 2 ofertas. #13 también se dicta en Apóstoles según OFUNIM 2026 (https://apostoles.gob.ar/ofunim).

### Universitarias

| # | Institución | Carrera | Formación | Área |
|---|---|---|---|---|
| 19 | UNaM — Facultad de Ciencias Forestales (Eldorado) | Tecnicatura Universitaria en Sistemas de Información Geográfica y Teledetección | tecnicatura-universitaria (pregrado, 2 años, a distancia desde 2026, preinscripción 2027) | `datos-ia` |
| 20 | UNaM — Facultad de Arte y Diseño (Oberá) | Licenciatura en Tecnología Educativa y Mediación Digital | ciclo-complementacion (a distancia, preinscripción hasta 12/02/2027, requiere título docente) | `tecnologia-educativa` |
| 21 | Universidad de la Cuenca del Plata (Posadas) | Licenciatura en Diseño Gráfico y Multimedia (4 años; intermedio: Téc. Univ. en Diseño y Animación Digital) | licenciatura | `diseno-digital` |
| 22 | Universidad Gastón Dachary, UGD Virtual | Ciclo de Licenciatura en Diseño Estratégico y Digital (1,5 años, 100% virtual, inscripciones marzo 2027) | ciclo-complementacion | `diseno-digital` |

Fuentes: https://www.fcf.unam.edu.ar/carreras/tec-univ-sist-infor-geo-tele/ · https://www.fayd.unam.edu.ar/novedades/abierta-las-preinscripciones-la-licenciatura-en-tecnolog%C3%ADa-educativa-y-mediaci%C3%B3n-digital · https://portal.ucp.edu.ar/carreras/licenciatura-en-diseno-grafico-y-multimedia (sede Posadas: “Inscribite”) · https://virtual.ugd.edu.ar/ar/courses/ciclo-lic-diseno-estrategico

---

## Grupo B — Confirmadas, pero frontera de área o de vigencia (21)

Existen y están vigentes (salvo indicación), pero su encuadre en las áreas del sitio es discutible o falta confirmar convocatoria. Requieren decisión editorial antes de cargar.

**Diseño gráfico/publicitario** (perfil diseño tradicional, no exclusivamente digital):

- Comercio Nº 2 (Jardín América) — Tecnicatura Superior en Diseño Gráfico y Publicitario — `diseno-digital` — activa en SIGI. **Institución nueva.** https://inscripciones.sigi-des.com.ar/
- ISET (Posadas) — Técnico Superior en Diseño Gráfico y Publicitario (Res. SPEPM 298/10) — `diseno-digital` — sitio oficial. **Institución nueva.** https://leoniset.edu.ar/estudiar-diseno-grafico-en-posada-misiones/
- IPESMI (Posadas) — Técnico Superior en Diseño Gráfico — `diseno-digital` — sitio oficial (institución ya registrada). https://ipesmi.edu.ar/carreras/tecnicatura/tecnico-superior-en-diseno-grafico/
- Instituto Superior Antonio Ruiz de Montoya (Posadas) — Tecnicatura Superior en Gestión del Diseño Gráfico (2,5 años, Res. SPEPM 230/24, curso de ingreso 24-feb-2027) — `diseno-digital` (institución ya registrada). https://isparm.edu.ar/oferta/carreras-tecnicas/gestion-diseno-grafico
- UNaM FAyD (Oberá) — Diseño Gráfico, título Diseñador Gráfico (grado, presencial) — `diseno-digital`. https://www.fayd.unam.edu.ar/carreras/dg

**Datos con orientación no informática:**

- UNaM FHyCS (Posadas) — Licenciatura en el Tratamiento y Análisis de Datos para la Investigación Socioeconómica, LITADIS (grado, 5 años) — `datos-ia` borde Ciencias Sociales. https://ingreso.fhycs.unam.edu.ar/litadis.html

**Vigencia 2027 no confirmada en menú oficial:**

- UGD Virtual — Tecnicatura en Desarrollo de Software (18 meses, Res. 52/A/23) — `programacion` — página viva pero ausente del menú actual de UGD Virtual/Tecnología 2026. Confirmar con UGD. https://virtual.ugd.edu.ar/ar/courses/software
- Instituto Superior Técnico Urugua-í, ISTU (Wanda) — Técnico Superior en Desarrollo de Software y Técnico Superior en Ciencia de Datos — `programacion` / `datos-ia` — figuran en el sitio oficial activo (https://istu.edu.ar/), presentadas en 2021; sin anuncio de cohorte 2027 localizable. (Su tercera carrera, Análisis de Sistemas, ya está registrada como pendiente: ver Cambios de estado.)

**Solo menú oficial, sin ficha detallada:**

- Instituto Superior Escuela de Robótica e Inglés (San Vicente) — Tecnicatura Superior en Ciencia de Datos e Inteligencia Artificial — `datos-ia`. https://escuelaroboticaeingles.edu.ar/

**Industriales/automotrices** (área `mecatronica`/`electronica` discutible):

- Instituto Superior Adolfo Kolping (Puerto Rico) — Tecnicatura Superior en Mantenimiento Industrial (3 años, Res. 306/14, cursada 2026 verificable) — `mecatronica`. **Institución nueva.**
- Instituto Superior en Tecnología Automotriz (Posadas) — Tecnicatura Superior en Mecánica Automotriz — `mecatronica` — activa en SIGI. **Institución nueva.** https://inscripciones.sigi-des.com.ar/

**Públicas SIGI activas de encuadre difuso:**

- Instituto Superior de Formación y Desarrollo Rural (Cerro Azul) — Tecnicatura Superior en Gestión de la Producción Agropecuaria con Especialización en Informática para la Administración y Gestión — `informatica`/`gestion-tecnologia` borde agropecuario. **Institución nueva.**
- ISPAO (Oberá) — Tecnicatura Superior en Producción Musical Aplicada a la Comunicación Multimedial — `diseno-digital`/`otro` borde arte-medios. **Institución nueva.**
- Escuela Superior de Música, ESMU (Posadas) — Tecnicatura Superior en Sonorización y Musicalización con Medios Electroacústicos — `otro` borde música-tecnología. **Institución nueva.**
- Instituto Superior Politécnico Misiones Nº 1 (Posadas) — Tecnicatura Superior en Periodismo Digital y Comunicación Institucional (nueva 2027) — `diseno-digital` borde comunicación (institución ya registrada).

**Comunicación y gestión digital** (`diseno-digital` borde / `gestion-tecnologia`):

- Instituto Superior Cristo Rey (Apóstoles) — Tecnicatura Superior en Comunicación Digital Periodística / Community Manager — institución ya registrada; figura en OFUNIM 2026. https://apostoles.gob.ar/ofunim
- INCADE (Posadas y sede Apóstoles inaugurada en 2026) — Tecnicatura Superior en Marketing y Publicidad Digital; y Administración Digital de Empresas / Gestión y Transformación Digital de Empresas (verificar si son un mismo plan renombrado). https://incade.edu.ar/tecnicaturas-superiores/

**Cambio de oferta a verificar (no es alta simple):**

- Centro Educativo Integral San Jorge (Posadas): su sitio actual (inscripción 2027 abierta) lista **Análisis de Sistemas** y **Diseño Gráfico** (3 años, presencial c/u) y ya no lista la Tecnicatura en Redes Informáticas hoy registrada. Antes de cargar: confirmar si Redes se discontinuó/renombró y dar de alta Análisis de Sistemas (+ Diseño Gráfico al Grupo B). http://ceisanjorge.com.ar/

---

## Grupo C — Solo registro (SPEPM/DES), vigencia no confirmada (12 grupos)

No publicar sin reconfirmación directa: los listados oficiales son acumulativos e incluyen planes históricos.

- Instituto Nuestra Señora de Lourdes (Campo Grande) — Tecnicatura Superior en Informática Empresarial — solo SPEPM; su web oficial solo publica niveles inicial/primario/secundario.
- Instituto Mariano W. Pachecoy (Puerto Iguazú) — Profesorado de Educación Secundaria en TIC y Profesorado de Educación Tecnológica — solo SPEPM Docente; ausentes de su oferta oficial actual.
- IPET 1308 (Oberá) — Analista Programador Web y Técnico Superior en Automatización y Robótica — su web lista Analista Sistemas/Automatización con cursos de 2018-2019; la guía universitaria municipal de Oberá 2025 sí menciona Analista de Sistemas de Computación. Sin evidencia de convocatoria 2026/27.
- Fundación Lacademia — Tecnicatura en Automatización y Robótica — solo SPEPM y nota 2022; su oferta actual es solo Analista Programador Web.
- IAES Puerto Rico — Desarrollo Web y Soporte Técnico de Computadoras y Redes — solo listados antiguos; el menú oficial vigente no los incluye.
- Instituto Huellas Misioneras (Eldorado) — Técnico Superior en Electricidad Industrial — su página de inscripciones 2027 lista solo carreras de salud.
- Instituto Alfa y Superior Cristo Redentor (Posadas) — Administración y Gestión de Recursos Digitales; Superior Ceferino Namuncurá (San Vicente) — Marketing y Publicidad Digital — solo SPEPM, sin web oficial que confirme.
- UNaM Facultad de Ingeniería — pregrados por cohorte "Sin inscripción actual" en su página oficial de carreras: Tecnicatura Universitaria en Mantenimiento Industrial, en Equipamiento Agroindustrial, en Instalaciones Eléctricas, en Gestión y Mantenimiento Foresto Industrial y en Electrónica. (El catálogo central UNaM los sigue mostrando con sello Ingreso 2027; prevalece la ficha de la facultad.)
- UNaM FCEQyN (Apóstoles) — Tecnicatura Universitaria en Tecnologías de la Información: ficha oficial "NO ABRE INSCRIPCIÓN para el ciclo 2026" y ausente del Ingreso 2027.
- Instituto Superior Hernando Arias de Saavedra — Profesorado de Educación Secundaria en Informática también en Eldorado y San Vicente (solo SPEPM Docente; el catálogo lo registra en Posadas y Oberá): verificar sedes antes de agregar ofertas.
- UCP — Ingeniería en Sistemas de Información también en sede Leandro N. Alem ("Consultar" en el portal): verificar antes de agregar la oferta.
- IPESMI — Analista de Sistemas en sede Oberá (prensa 2024 + SPEPM): probable oferta adicional de la carrera ya registrada en Posadas; verificar vigencia 2027. Su sede Eldorado solo tiene Enfermería.

## Cambios de estado de lo ya registrado

1. **Instituto Superior San Agustín (Apóstoles):** sigue abierto, pero el Profesorado de Educación Secundaria en Informática **no está en su oferta 2026** (FAQ oficial: profesorados de Agronomía, Geografía, Historia, Educación Física, Lengua, Matemática y Música; tecnicaturas de salud/administración). Coincide con OFUNIM 2026. El registro SPEPM Docente lo sigue listando. → La carrera registrada como "pendiente" probablemente no tuvo cohorte 2026; confirmar baja o continuidad antes de republicarla. https://www.institutosuperiorsanagustin.com.ar/
2. **IPET 1308 (Oberá):** sin evidencia oficial de convocatoria 2026/27 (web desactualizada, "Inscripción 2025"). Mantener pendiente. **Corrección de dato:** el catálogo lo marca gestión `publica`; su web dice "Establecimiento **Público de Gestión Privada**" (Res. 89/94) → corresponde `privada`. https://www.ipet1308.com/main/
3. **Instituto Superior Técnico Urugua-í (Wanda):** corregir ficha — gestión `sin-datos` y nota "Sin sitio web propio activo" quedaron viejas: el sitio https://istu.edu.ar/ está activo, es institución privada (SPEPM 0919) y lista tres carreras tech (ver Grupo B). Su carrera registrada (Análisis de Sistemas Informáticos, pendiente) sigue sin anuncio de cohorte 2027 localizable.
4. **Silicon Misiones — Tecnicatura Universitaria en Mecatrónica (Posadas):** no es una discontinuada simple. La extensión UTN-FRRe **sí abrió inscripción 2026 en Posadas** (hasta 15/02/2026, con egresados de una cohorte en dic-2025), pero el anuncio de tecnicaturas UTN-FRRe para 2027 ya no incluye Mecatrónica en Posadas (un plan 2027 de Mecatrónica fue aprobado para Santo Tomé, Corrientes). → Estado Posadas 2027: en pausa/no confirmada. https://siliconmisiones.gob.ar/tum/
5. **UGD — Tecnicatura Universitaria en Robótica y Automatización Industrial:** sigue sin oferta vigente detectable (menú Tecnología 2026 sin la carrera). Mantener discontinuada.
6. **INCADE:** el catálogo ya registra su carrera "nueva" (Diseño Gráfico Digital, inscripciones 2027). Además inauguró sede en Apóstoles (2026) con Marketing y Publicidad Digital y Gestión y Transformación Digital: ver Grupo B.

## Descartados (con motivo)

- **Virtual con sede central fuera de Misiones** (regla de alcance actual): Universidad Siglo 21 (CAU Posadas/Apóstoles solo de apoyo): Ingeniería en Software, Lic. en Informática, Lic. en Ciencia de Datos, Lic. en IA y Robótica, Lic. en Seguridad Informática, Tec. Univ. en Redes y Telecomunicaciones, etc. — si el criterio cambiara a "virtual con CAU en Misiones" serían ~9 altas. UCSF: Lic. en Tecnología de la Información – CCC y afines a distancia (sede central Santa Fe). UCP: Téc. Univ. en Diseño y Programación de Videojuegos (Corrientes/en línea, sin Posadas) y Lic. en Sistemas de Información (solo Formosa).
- **Posgrado/diplomaturas:** Diplomatura en Gestión de la Ciberseguridad (UGD), especializaciones UNaM en TIC, etc.
- **Sin inscripción vigente:** UNaM TUTI Apóstoles; pregrados FI por cohorte (Grupo C); Tecnicatura Universitaria en Industria Textil FAyD ("inscripciones cerradas").
- **Fuera de las áreas tech del sitio:** Ingeniería Civil, Ingeniería Industrial, Lic. en Higiene y Seguridad, ingenierías forestal/agronómica/química/alimentos (UNaM); Diseño de Moda (EPET 2), Relaciones Públicas (ITEC 3) y Movilidad y Seguridad Vial (Garupá) en SIGI; Energía(s) Renovables varias (área inexistente en el sitio); UTN sin facultad regional en Misiones (sus tecnicaturas son Resistencia/Goya/Formosa); UCASAL/UNNE/UAI/UdeMM/UCAMI/UNISUD en Misiones sin carreras tech presenciales en alcance.
- **No son superior:** trayectos infantiles/juveniles de la Escuela de Robótica provincial (Posadas) y cursos de formación del ISTU; nivel secundario técnico (p. ej. Electrónica del ISAK, ITEC Iguazú).

## Próximos pasos sugeridos

1. Decidir el criterio para el Grupo B (¿diseño gráfico no-digital, gestión/marketing digital, comunicación digital, mantenimiento industrial y datos sociales cuentan como tech del catálogo?).
2. Cargar Grupo A en el catálogo (requiere crear 10 instituciones y localidades nuevas en `locations.json`: Eldorado, Leandro N. Alem, Puerto Iguazú, Puerto Rico y San Vicente) y corregir los Cambios de estado 1–3.
3. Reconversar con ISTU, IPET 1308, San Agustín, San Jorge y UGD (Desarrollo de Software) para cerrar vigencia 2027.

*Investigación realizada el 17/12/2026 contra fuentes oficiales consultadas en esta fecha. Las inscripciones y planes pueden cambiar; verificar siempre en el sitio oficial enlazado.*

**Estado al 17/12/2026:** el Grupo A (22 carreras, 10 instituciones nuevas) y las correcciones de estado 1–3 ya fueron cargadas al catálogo (`src/data/careers`, `src/data/institutions`, `src/data/locations.json`): 80 carreras registradas en 46 instituciones, 75 publicables. Los Grupos B y C quedan en espera de decisión editorial.
