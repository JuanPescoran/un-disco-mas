# Un disco más

Propone la próxima carga de cada ejercicio, con su motivo y sus datos, para un entrenador de fuerza con pocos alumnos adultos y sanos; nada cambia hasta que el entrenador aprueba o corrige.

Nació de un proyecto universitario en grupo. Esta versión está escrita desde cero.

## Cómo probarlo

Con Node 22.12 o superior:

```
npm ci
npm run probar
npm run dev
```

`npm ci` e instalar necesitan internet; la aplicación no hace llamadas mientras se usa. Hoy la pantalla solo muestra en texto las propuestas de un ejemplo inventado (`src/datos/ejemplo.json`). Registrar, aprobar e importar archivos están en el núcleo (`src/nucleo/`), todavía sin botones.

## El cálculo, con un ejemplo

Sentadilla: 3 series de 6 a 8 repeticiones, barra de 20 kg, hoy 60 kg. El alumno hizo 8-8-8.

1. Todas las series llegaron al máximo, así que toca subir entre 2 % y 10 %: de 61,2 a 66 kg.
2. Con los discos disponibles (por pares, desde 1,25 kg) la primera carga en ese rango es 62,5 kg.
3. 62,5 kg es +4,2 %. A cada lado van un disco de 20 y uno de 1,25.

Con 20 kg, el mismo salto de 2,5 kg es 12,5 %: no sube, suma repeticiones y dice qué disco haría falta.

| Lo que pasó en la última sesión | Propuesta |
|---|---|
| Dolor | Decide el entrenador, con aviso de parar y consultar a un profesional de salud |
| Más de 14 días sin entrenar | Decide el entrenador |
| De 8 a 14 días | Repetir; si lo último que se hizo pesaba menos que el plan, se vuelve desde ahí |
| El plan cambió o no hay sesiones | Repetir la carga del plan |
| Se hizo una carga distinta de la pedida | Decide el entrenador |
| Alguna serie bajo el mínimo, o series de menos | Repetir; al tercer fallo seguido, bajar 10 % redondeando hacia abajo (60 → 54 → 52,5 kg). La cuenta empieza de nuevo si cambian la carga, las series o el rango; un día con dolor no cuenta |
| Dentro del rango | Sumar una repetición |
| Todas al máximo | Subir, o sumar repeticiones si no hay un salto de 2 % a 10 % |

Se aplica la primera fila que corresponda. Los días se configuran en cada plan.

El 1RM estimado se calcula con dos fórmulas a la vista: Epley, `carga × (1 + repeticiones / 30)`, y Brzycki, `carga × 36 / (37 − repeticiones)`. Para 100 lb × 6 dan 120,0 y 116,13. Es una estimación y no decide la carga.

## Cómo se comprobó

`npm run probar` corre casos fijos y propiedades con fast-check: toda propuesta se puede armar con los discos que hay, con dolor nunca hay carga y el orden en que se importan los archivos del alumno no cambia el resultado si no hay conflictos.

- Subir entre 2 % y 10 %: ACSM 2009, <https://pubmed.ncbi.nlm.nih.gov/19204579/>. Hay una actualización de 2026 que no se revisó. El ACSM aplica ese aumento cuando se hacen una o dos repeticiones más de las buscadas; aquí basta con que todas las series lleguen al máximo una vez, y eso es una decisión de diseño.
- Fórmulas de 1RM y su ejemplo: <https://en.wikipedia.org/wiki/One-repetition_maximum>.
- El tercer fallo, el −10 %, los días sin entrenar, el aviso sobre más de 10 repeticiones y el trato del dolor son decisiones de diseño, no resultados de un estudio.

## Límites

- No es consejo médico. No trata dietas ni peso corporal, y no está pensado para menores ni para personas lesionadas.
- Nadie lo ha probado todavía con un entrenador y sus alumnos.
- Los planes van en kilos, en múltiplos de 0,005 kg.
- Topes al leer un archivo: 5 millones de caracteres, 50 ejercicios, 20 000 sesiones y, por ejercicio, 20 pesos de disco, 100 pares y 4000 combinaciones.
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

MIT. Ver [LICENSE](LICENSE).
