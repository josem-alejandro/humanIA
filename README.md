# humanIA

Una exposición digital sobre lo humano, la inteligencia artificial y aquello que decidimos delegar.

**Experiencia:** https://josem-alejandro.github.io/humanIA/

## Desarrollo

Node.js 22 o posterior y pnpm 10.

```sh
pnpm install
pnpm dev
pnpm build
pnpm preview
pnpm validate:model
```

Vite + TypeScript + Three.js, sin servidor, analítica ni cuentas de visitante. Rubik Dirt para títulos gruesos y Manrope para lectura e interfaz. Ambas fuentes se alojan localmente; sus licencias OFL están en `docs/licenses`.

## Explorar

Arrastrar gira la escultura; rueda o pellizco cambia la distancia. Enfocar el visor y usar flechas, + y − permite operar con teclado. Los controles permiten cambiar fondo, restablecer cámara, activar giro, ocultar la interfaz, abrir ayuda y entrar en pantalla completa. El color elegido se guarda únicamente en el dispositivo.

El tutorial permite activar orientación mediante consentimiento explícito. Se utilizan cuaterniones relativos a una referencia, compensación de orientación de pantalla, límites orbitales e interpolación. El botón de recalibración redefine la referencia; se puede regresar a controles manuales. No hay seguimiento de posición física, cámara ni micrófono.

## Modelo

- Original intacto: `public/models/base.glb`, 57.270.000 bytes.
- Producción: `public/models/humania.glb`, 25.865.228 bytes (54,8 % menos).
- Dos millones de triángulos, 1.039.649 vértices, un material PBR gris, sin texturas ni animaciones.
- Compresión Meshopt sin simplificación ni cuantización: atributos de vértices idénticos y triángulos equivalentes con el mismo orden de orientación. Meshopt puede rotar cíclicamente los índices de un triángulo, sin cambiar su geometría.
- Informes en `docs/model-report.json` y `docs/gltf-validation.json`.
- El archivo fuente proporcionado es la única referencia de la escultura. No se atribuyen autoría, fecha, materiales físicos ni medidas reales no confirmadas.

`node scripts/optimize-model.mjs` regenera y verifica la versión comprimida. La malla sigue siendo densa: en móviles modestos puede haber menor fluidez. El visor se carga cerca de su sección, limita resolución y pausa cuando queda fuera de pantalla.

## Diseño y mantenimiento

`index.html`: contenido y estructura. `src/style.css`: identidad visual y responsive. `src/main.ts`: narrativa de scroll. `src/viewer.ts`: escena, controles, sensores y ciclo de vida. `public/images`: renders reales de la malla. `docs/design.md`: sistema visual.

Los renders se pueden regenerar en desarrollo abriendo `?capture=general`, `?capture=profile` o `?capture=detail` y pulsando **Guardar render**. La exportación se guarda localmente mediante un middleware de desarrollo; no existe en producción.

Cambiar textos no requiere modificar el motor 3D. Para cambiar el modelo, sustituir el original, ejecutar optimización y validación, actualizar encuadres y regenerar las imágenes. Las dimensiones del GLB no se publican como medidas físicas verificadas.

## Despliegue

`.github/workflows/pages.yml` instala dependencias desde el lockfile, valida el original, compila y publica en GitHub Pages mediante Actions. La ruta base es `/humanIA/`. La configuración de Pages debe usar **GitHub Actions** como origen.

La primera entrega utiliza un paquete ZIP en la release `assets-v1` y un flujo de importación para transportar los binarios sin credenciales locales ni Git LFS. El flujo comprueba SHA-256, extrae únicamente los recursos binarios y despliega con permisos de lectura del repositorio. El código fuente se mantiene directamente en main. El ZIP contiene solo el proyecto, sin dependencias instaladas ni credenciales.

## Verificación y límites

Véase `docs/qa.md`. Las capturas de escritorio y móvil están en `docs/screenshots/`. La compatibilidad física con sensores iPhone/Android y la respuesta a gestos multitáctiles deben comprobarse en dispositivos reales; la emulación de tamaño no sustituye esa prueba. La alternativa CSS de pantalla completa permite usar navegadores que rechazan Fullscreen API.

El código y la obra se publican para esta exposición. No se otorga una licencia de redistribución artística adicional por defecto.

Para descargar los recursos de la entrega en un clon nuevo: `python3 scripts/fetch-assets.py`. El modelo original y los renders PNG también están preservados dentro del ZIP de la release.

## Recorrido y contenido actualizado

La portada presenta «human», la escultura interactiva en el centro e «IA», sin ocultar las letras. El giro automático se puede activar o pausar siempre de forma explícita, incluso con movimiento reducido; esa preferencia solo modifica el estado inicial. Un humo ambiental discreto acompaña la pieza sin cambiar su geometría.

El recorrido continúa sobre una misma superficie con el concepto audiovisual, diez fotografías reales, el ensayo **La paradoja de la inteligencia** íntegro como HTML y una biografía confirmada por el artista. No se incluye ni se descarga el DOCX. La referencia del ensayo se conserva. Se han eliminado el pie de página, las líneas divisorias y los puntos decorativos de los enlaces.

El modo claro/oscuro afecta a toda la experiencia y se recuerda localmente. La galería admite desplazamiento nativo, arrastre con ratón, botones, teclado y ampliación mediante un diálogo accesible. El video original de 19,28 segundos, 1920 × 1080, se reproduce con controles nativos y sin audio automático.

Los nuevos medios se preservan en `humania-media-v2.zip`, en la release `assets-v1`, con SHA-256 verificado durante la compilación. `python3 scripts/fetch-assets.py` descarga tanto el modelo como los nuevos medios para trabajar desde un clon limpio.

## Experiencias faciales

«La mirada inversa» sigue la orientación de la cabeza mediante las matrices reales de MediaPipe, con referencia estable, zona muerta, límites y amortiguación. La cercanía se estima de forma relativa por el área facial; no es una medida física. La vista de cámara está oculta inicialmente. Hay recalibración, vista previa opcional y alternativa manual.

«De humano a dato» muestra el video reflejado, revela la topología oficial, desatura, erosiona la imagen mediante una máscara espacial y convierte sus puntos y aristas en partículas dirigidas al monitor real del GLB. Un único reloj gobierna seis fases de cinco segundos y la reflexión posterior. La secuencia espera a la detección y calibración, se pausa si pierde el rostro y permite pausar o terminar. La cámara se detiene a los 25 segundos y al abandonar la experiencia o la pestaña. El cierre también puede verse sin cámara.

El servicio de cámara es compartido, solo solicita video y conserva los datos en memoria temporal. No hay grabación, identificación de personas, almacenamiento facial, analítica ni transferencia de imágenes. MediaPipe 0.10.32, WASM y el modelo se sirven desde el mismo sitio; `prepare-vision.mjs` prepara los recursos y verifica el SHA-256 del modelo durante el build. Se intenta un worker con GPU y se conserva una alternativa CPU. El renderizador y el GLB se reutilizan en todas las secciones sin modificar el material o la geometría originales.

Los parámetros artísticos están en `src/experience-config.ts`: duración de fase, frecuencia de detección, límites de orientación, densidad, puntos, partículas y anclaje del monitor. El deslizador de la portada regula el giro; las respuestas admiten 48 caracteres y se ajustan dentro de la pantalla. La galería circula automáticamente, se detiene al interactuar y permite deslizar. La pantalla completa incluye giro de orientación con alternativa CSS.

Verificación: `node scripts/test-face-pose.mjs`, `pnpm validate:model`, `pnpm build`. La detección real y la secuencia completa se verifican localmente con el retrato oficial de prueba de MediaPipe mediante `?face-fixture`, disponible solo en desarrollo y claramente marcado. La imagen de prueba no se publica. Esto no constituye una prueba de cámara física ni de Safari/iPhone: se deben comprobar directamente sus permisos, sensores y orientación en esos dispositivos. El diseño adaptable, los controles y la alternativa sin cámara se inspeccionan en Chrome.
