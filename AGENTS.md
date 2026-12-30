# Un disco más

Propone la próxima carga de fuerza con su motivo; el entrenador decide.

Autonomía: 1

## Comandos
- Instalar: `npm ci`
- Tipos: `npm run tipos`
- Probar: `npm run probar`
- Compilar: `npm run compilar`
- Recorrer la pantalla (fuera de CI, pide Playwright): `python scripts/recorrer.py`

## Mapa
- `src/nucleo/` reglas, discos, 1RM, decisiones y archivos. Entrada: `index.ts`.
- `src/pantalla/` React. Las reglas salen del núcleo; `escena.ts` dibuja la barra con three.
- `complemento-publicacion.ts` escribe `sw.js` y la política de contenido al compilar.
- `src/datos/ejemplo.json` plan y sesiones inventadas.
- `pruebas/` Vitest y fast-check.
- `docs/decisiones.md` por qué es así.

## Reglas
- El núcleo no usa pantalla, red, reloj ni azar: la fecha entra como argumento.
- La carga del plan solo cambia con `aprobar`, `corregir` o una edición del entrenador.
- Con dolor no se propone carga.
- Todo error de entrada es `ErrorDeEntrada` y dice el dato y cómo corregirlo.
- Nada de internet en la pantalla ni estilos o scripts en línea: la política los bloquea.
- Español de Perú; identificadores sin tildes ni ñ.
