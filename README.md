# Un disco más

[![CI](https://github.com/JuanPescoran/un-disco-mas/actions/workflows/ci.yml/badge.svg)](https://github.com/JuanPescoran/un-disco-mas/actions/workflows/ci.yml)

> **Cerrado el 31 de diciembre de 2026.** Se midió con 3,390 sesiones reales de 38 personas. En las 2,875 en que propone una carga, el 82 % de las veces es la misma que «si completaste todo, sube un salto». Donde difiere, acierta tanto como esa regla: 256 a 255. **No lo uses para entrenar:** quedan errores conocidos, algunos con el aviso de dolor, en [el borrador que no se fusionó](https://github.com/JuanPescoran/un-disco-mas/pull/1). El código queda como referencia; [el detalle](docs/decisiones.md#por-qué-se-cerró).

Propone la próxima carga de cada ejercicio, con su motivo y sus datos, para un entrenador de fuerza con pocos alumnos adultos y sanos; nada cambia hasta que el entrenador aprueba o corrige.

![La barra cargada en el gimnasio, con la propuesta de 62.5 kg por aprobar](docs/captura.png)

[Demo](https://juanpescoran.github.io/un-disco-mas/) · **In English:** a strength coach's assistant. It compares what was prescribed with what was lifted and proposes the next load with its reason; nothing changes until the coach approves it. It only suggests loads you can build with the plates you own. TypeScript, works offline, 3D barbell with three.js. Files travel by hand, so an athlete's file can add sessions but never change the plan.

Nació de un proyecto universitario en grupo. Esta versión está escrita desde cero.

## Cómo probarlo

Con Node 22.12 o superior:

```
npm ci
npm run probar
npm run dev
```

`npm run dev` muestra la dirección para abrirla. El modo sin conexión solo existe en la versión compilada:

```
npm run compilar
npx vite preview
```

Instalar las dependencias necesita internet; la aplicación no hace llamadas a otros sitios mientras se usa.

Trae un ejemplo inventado, con sus fechas corridas para que la última sesión sea de hace cuatro días.

- **Entrenador:** mira la propuesta de cada ejercicio, con sus datos y su regla; la aprueba o la corrige con un motivo. Arma su plan en «Plan», exporta el archivo y luego importa el que devuelve su alumno. Si usa dos equipos, trae el del otro con «Importar de mi otro equipo».
- **Alumno:** importa el archivo de su entrenador, toca cuántas repeticiones hizo, anota la serie y exporta el suyo.
- **La barra:** si la propuesta pide otro disco, espera fuera y entra al aprobar. Al tocar la barra se separan los discos de cada lado.
- **Importar:** lo que no entró se dice. Si el plan cambió por separado en dos equipos, se muestra en qué se diferencian y eliges cuál queda.

## El cálculo, con un ejemplo

Sentadilla: 3 series de 6 a 8 repeticiones, barra de 20 kg, hoy 60 kg. El alumno hizo 8-8-8.

1. Todas las series llegaron al máximo, así que toca subir entre 2 % y 10 %: de 61.2 a 66 kg.
2. Con los discos disponibles (por pares, desde 1.25 kg) la primera carga en ese rango es 62.5 kg.
3. 62.5 kg es +4.2 %. A cada lado van un disco de 20 y uno de 1.25.

Con 20 kg, el mismo salto de 2.5 kg es 12.5 %: no sube, suma repeticiones y dice qué disco haría falta.

| Lo que pasó en la última sesión | Propuesta |
|---|---|
| Dolor | Decide el entrenador, con aviso de parar y consultar a un profesional de salud |
| Más de 14 días sin entrenar | Decide el entrenador |
| De 8 a 14 días | Repetir; si lo último que se hizo pesaba menos que el plan, se vuelve desde ahí |
| El plan cambió o no hay sesiones | Repetir la carga del plan |
| Se hizo una carga distinta de la pedida | Decide el entrenador |
| Alguna serie bajo el mínimo, o series de menos | Repetir; al tercer fallo seguido, bajar 10 % redondeando hacia abajo (60 → 54 → 52.5 kg). La cuenta empieza de nuevo si cambian la carga, las series o el rango; un día con dolor no cuenta |
| Dentro del rango | Sumar una repetición |
| Todas al máximo | Subir, o sumar repeticiones si no hay un salto de 2 % a 10 % |

Se aplica la primera fila que corresponda. Los días se configuran en cada plan.

El 1RM estimado se calcula con dos fórmulas a la vista: Epley, `carga × (1 + repeticiones / 30)`, y Brzycki, `carga × 36 / (37 − repeticiones)`. Para 100 lb × 6 dan 120.0 y 116.13. Es una estimación y no decide la carga.

## Cómo se comprobó

`npm run probar` corre casos fijos y propiedades con fast-check: toda propuesta se puede armar con los discos que hay, con dolor nunca hay carga y el orden en que se importan los archivos del alumno no cambia el resultado si no hay conflictos.

La pantalla se recorre con Playwright en 360×640 y 1280×800, sobre la versión compilada: aprobar, corregir, anotar tres series, dolor, exportar, importar (un archivo roto, el del alumno, dos planes cruzados y el primero que abre un alumno), plan nuevo, volver a abrir sin conexión y la barra sin 3D. No corre en CI porque necesita instalar un navegador:

```
npm run compilar
python scripts/recorrer.py
```

Necesita Python con `playwright` y su Chromium.

- Subir entre 2 % y 10 %: ACSM 2009, <https://pubmed.ncbi.nlm.nih.gov/19204579/>. Hay una actualización de 2026 que no se revisó. El ACSM aplica ese aumento cuando se hacen una o dos repeticiones más de las buscadas; aquí basta con que todas las series lleguen al máximo una vez, y eso es una decisión de diseño.
- Fórmulas de 1RM y su ejemplo: <https://en.wikipedia.org/wiki/One-repetition_maximum>.
- El tercer fallo, el −10 %, los días sin entrenar, el aviso sobre más de 10 repeticiones y el trato del dolor son decisiones de diseño, no resultados de un estudio.

## Límites

- No es consejo médico. No trata dietas ni peso corporal, y no está pensado para menores ni para personas lesionadas.
- Nadie lo ha probado todavía con un entrenador y sus alumnos.
- La pantalla solo se probó en Chromium con celular simulado: falta un teléfono de verdad, Safari, Firefox y un lector de pantalla. Tampoco se probó instalarla como aplicación en un dispositivo.
- Los datos viven en el navegador de cada equipo. Si se borran los datos del sitio, se pierden: exporta tu archivo.
- Para abrir sin conexión hay que haber abierto la aplicación al menos una vez con conexión, desde `https` o `localhost`.
- La barra en 3D necesita WebGL. Sin él se muestra una barra plana. El dibujo es una ayuda, no está a escala: con muchos discos se adelgazan para que entren.
- El archivo viaja a mano: nada se sincroniza solo.
- Los ejercicios son de barra; no hay mancuernas ni máquinas.
- Los planes van en kilos, en múltiplos de 0.005 kg.
- Topes al leer un archivo: 5 millones de caracteres, 50 ejercicios, 20,000 sesiones y, por ejercicio, 20 pesos de disco, 100 pares y 4,000 combinaciones.
- Las sesiones con fecha posterior a hoy no se usan y se avisa; si una trae dolor, decide el entrenador.
- Un archivo es el plan de un solo alumno: cada alumno necesita un plan con su propio identificador.
- Una sesión por ejercicio y por día; registrar otra vez la corrige.
- El dolor frena la propuesta del ejercicio donde se anotó, mientras esa sea su última sesión. No frena los demás ejercicios.
- Los archivos no van firmados ni cifrados: no se comprueba quién los envía. El alumno puede escribir en su archivo las sesiones que quiera, y quien abra un JSON con un editor puede cambiarlo.
- Al juntar archivos hay que decir quién lo envía. Del alumno solo entran sesiones. Del entrenador entran plan y decisiones, y las sesiones propias no se pisan.
- Si el plan se edita por separado en dos equipos, no se mezcla: se muestran los dos y se elige uno.
- El plan recuerda sus últimas 200 revisiones; una copia más antigua que eso se trata como edición aparte.
- Con pocos discos, bajar 10 % puede terminar siendo bastante más de 10 %; el motivo muestra la carga a la que queda.

## Licencia

MIT. Ver [LICENSE](LICENSE). La letra Archivo (SIL Open Font License 1.1), three.js y React (MIT) van con sus licencias en [public/licencias.txt](public/licencias.txt).
