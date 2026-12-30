# Decisiones

## Dependencias
- **Qué:** React 19 y react-dom para la pantalla; Vite 8, `@vitejs/plugin-react`, TypeScript, Vitest 5, fast-check y los tipos de React para desarrollar. **Por qué:** es la base acordada. **Descartado:** librerías de validación y de fechas; alcanzan unas funciones.

## Cargas en gramos enteros
- **Qué:** se suma en gramos, con paso de 5 g; hasta 20 tipos de disco, 100 pares y 1000 kg. **Por qué:** sin errores de decimales y con un cálculo acotado. **Descartado:** sumar kilos con decimales.

## Barra y discos en cada ejercicio
- **Qué:** cada ejercicio lleva su barra y sus discos. **Por qué:** `proponer` no necesita nada más y hay barras distintas. **Descartado:** un solo juego por plan.

## Armar la carga
- **Qué:** se busca la menor cantidad de discos por lado. **Por qué:** tomar siempre el más pesado falla con pares limitados. **Descartado:** el método voraz.

## Qué se pidió
- **Qué:** cada sesión guarda la carga, las series y el rango que se pedían. **Por qué:** comparar contra lo pedido aunque el plan cambie. **Descartado:** comparar contra el plan de hoy.

## Casos que la regla base no cubría
- **Qué:** sin sesiones con el plan actual, se repite la carga del plan; si se hizo otra carga, decide el entrenador; una serie que falta cuenta como fallo y las series extra no cuentan. **Por qué:** no inventar una subida sobre datos que no son los pedidos. **Descartado:** proponer a partir de la carga que el alumno eligió.

## La ventana de subida
- **Qué:** la menor carga armable entre +2 % y +10 %, ambos incluidos. **Por qué:** el salto prudente. **Descartado:** la mayor de la ventana.

## Disco que falta
- **Qué:** se sugiere el disco común más chico que suba de 2 % a 10 % al ponerlo en los dos lados. **Por qué:** es concreto y se puede comprar. **Descartado:** decir solo que no hay salto.

## Fallos seguidos
- **Qué:** cuentan las últimas sesiones seguidas con fallo en la carga actual. Con el tercero se baja; si no hay carga menor, decide el entrenador. **Por qué:** cambiar de carga empieza de nuevo.

## Aprobar
- **Qué:** `aprobar` y `corregir` reciben la propuesta que se mostró y la recalculan. **Por qué:** no aprobar algo que ya cambió. **Descartado:** aceptar la propuesta tal como llega.

## Juntar archivos
- **Qué:** una sesión se identifica por ejercicio, fecha y versión; vale la versión más alta y dos datos distintos con la misma se rechazan. Del plan vale la revisión más alta. **Por qué:** importar en cualquier orden y repetido da lo mismo. **Descartado:** que gane el último archivo importado.
