# Un disco más

Propone la próxima carga de fuerza con su motivo; el entrenador decide.

Autonomía: 1

## Comandos
- Instalar: `npm ci`
- Tipos: `npm run tipos`
- Probar: `npm run probar`
- Compilar: `npm run compilar`

## Mapa
- `src/nucleo/` reglas, discos, 1RM, decisiones y archivos. Entrada: `index.ts`.
- `src/pantalla/` React. Solo llama al núcleo.
- `src/datos/ejemplo.json` plan y sesiones inventadas.
- `pruebas/` Vitest y fast-check.
- `docs/decisiones.md` por qué es así.

## Reglas
- El núcleo no usa pantalla, red, reloj ni azar: la fecha entra como argumento.
- La carga del plan solo cambia con `aprobar`, `corregir` o una edición del entrenador.
- Con dolor no se propone carga.
- Todo error de entrada es `ErrorDeEntrada` y dice el dato y cómo corregirlo.
- Español de Perú; identificadores sin tildes ni ñ.
