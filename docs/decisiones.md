# Decisiones

## Dependencias
- **Qué:** React 19 y react-dom para la pantalla; Vite 8, `@vitejs/plugin-react`, TypeScript, Vitest 5, fast-check y los tipos de React para desarrollar. **Por qué:** es la base acordada. **Descartado:** librerías de validación y de fechas; alcanzan unas funciones.

## three.js para la barra
- **Qué:** `three` 0.188 (MIT), cargado después del primer pintado; `@types/three` para desarrollar. **Por qué:** discos con canto, sombra y número piden 3D de verdad. **Descartado:** dibujar con CSS o SVG (se ve plano) y escribir un trazador propio (más código). Cuesta unos 140 KB comprimidos.

## Letra Archivo
- **Qué:** `@fontsource-variable/archivo` dentro del repositorio. **Por qué:** números firmes y legibles, y se ve igual sin conexión. **Descartado:** la letra del sistema.

## Service worker propio
- **Qué:** un complemento de Vite escribe `sw.js` con la lista de lo compilado. **Por qué:** abrir sin conexión sin dependencia nueva. **Descartado:** `vite-plugin-pwa`.

## Ejemplo con fechas corridas
- **Qué:** la pantalla corre las fechas del ejemplo; el archivo y el núcleo no cambian. **Por qué:** con fechas fijas todo acabaría en «decide el entrenador». **Descartado:** fijar la fecha de hoy.

## Importar
- **Qué:** en pantalla, la vista dice quién envía (con un botón aparte para el otro equipo del entrenador). Un archivo de otro plan reemplaza, y antes pregunta si hay un plan propio; el ejemplo sin tocar y un plan vacío se reemplazan. **Por qué:** no preguntar algo que la vista ya sabe ni perder sin avisar.

## Node en las pruebas
- **Qué:** `@types/node` 22 para desarrollar. **Por qué:** el complemento de publicación usa `node:fs`.

## Cargas en gramos enteros
- **Qué:** se suma en gramos, con paso de 5 g; hasta 20 tipos de disco, 100 pares, 4,000 combinaciones y 1,000 kg. **Por qué:** sin errores de decimales y con un cálculo acotado. **Descartado:** sumar kilos con decimales.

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
- **Qué:** cuentan las últimas sesiones seguidas con fallo y con la misma carga, series y rango que el plan; un día con dolor se salta, porque el fallo puede venir del dolor. Con el tercero se baja; si no hay carga menor, decide el entrenador. **Por qué:** cambiar de carga empieza de nuevo.

## Vuelta de una pausa
- **Qué:** de 8 a 14 días se parte de la última carga hecha si fue menor que la del plan. **Por qué:** volver de una pausa no puede pedir más de lo último que se levantó. **Descartado:** dejarlo al entrenador, como sugería la revisión: la carga menor ya es prudente y él igual la aprueba.

## Pausa después de aprobar
- **Qué:** una carga ya aprobada deja de valer cuando empieza una pausa corta y otra vez cuando pasa a larga; lo que se decide durante la pausa sí vale. **Por qué:** lo normal es aprobar al día siguiente de entrenar, y así las reglas de pausa no se veían nunca. **Descartado:** solo avisar; la carga seguía pareciendo aprobada.

## Corregir la sesión de hoy
- **Qué:** parte de la carga, las series y el dolor guardados. **Por qué:** empezar en blanco borraba el dolor y ponía la carga del plan en vez de la usada. **Descartado:** volver a preguntar todo.

## Lo que ya hay en el equipo
- **Qué:** se pregunta antes de reemplazar cualquier plan usado, también el ejemplo; dos pestañas abiertas se ponen al día entre ellas; cada equipo recuerda su vista. **Por qué:** se perdía lo anotado sin avisar. **Descartado:** guardar varios planes por equipo: es otra pantalla y otro formato.

## Aprobar
- **Qué:** `aprobar` y `corregir` reciben la propuesta que se mostró y la recalculan. **Por qué:** no aprobar algo que ya cambió. **Descartado:** aceptar la propuesta tal como llega.

## Juntar archivos
- **Qué:** quien llama dice de quién viene. Del alumno entran sesiones; del entrenador, plan y decisiones, sin pisar las sesiones del alumno. **Por qué:** el archivo del alumno no puede cambiar cargas ni fabricar aprobaciones. **Descartado:** que gane la revisión más alta.

## Planes cruzados
- **Qué:** cada plan guarda la huella de sus revisiones anteriores. Si ninguno de los dos salió del otro, se devuelven ambos y se elige; las decisiones del que se descarta no se agregan, y las propias nunca se borran. **Por qué:** el número de revisión no dice quién salió de quién. **Descartado:** mezclar ejercicio por ejercicio.

## Sesiones
- **Qué:** una sesión se identifica por ejercicio, fecha y versión; vale la versión más alta y dos datos distintos del alumno con la misma se rechazan. **Por qué:** importar repetido o en otro orden da lo mismo.

## Números y mensajes
- **Qué:** punto decimal y coma de miles; los mensajes dicen «Sesión 3, serie 2» en vez de la ruta interna, que queda en `ErrorDeEntrada.dato`. **Por qué:** así se escribe en el Perú y así se entiende. **Descartado:** traducir los mensajes solo en la pantalla.
