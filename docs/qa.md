# Verificación

Fecha: 2 de diciembre de 2026.

## Comprobado

- Compilación Vite y análisis TypeScript sin errores.
- Khronos glTF Validator: cero errores y cero advertencias en el original. Una información: coordenadas UV sin textura asociada.
- Decodificación Meshopt: atributos de vértices exactamente iguales y todos los triángulos equivalentes, incluido su orden de orientación.
- Renderizado del modelo en Chrome: perspectiva general, perfil y detalle superior; renders exportados desde la geometría real.
- Revisión visual de portada a 1470 × 801 y 390 × 844, con capturas.
- Carga diferida del visor, progreso de descarga real y contenido editorial independiente.
- Entrada a pantalla completa, selector de fondo en modo expandido, contraste en fondo papel, zoom, restablecimiento y apertura del tutorial mediante interacción de navegador.
- Ruta base de producción `/humanIA/`, fuentes locales y recursos compilados.

## Implementado; requiere prueba física adicional

- Rotación táctil y pellizco multitáctil.
- Permiso de movimiento de Safari/iOS, eventos reales de orientación, calibración y recalibración.
- Cambio físico vertical/horizontal y alternativa CSS en Safari iPhone.
- Fluidez en teléfonos de gama baja. La compresión reduce descarga; mantiene dos millones de triángulos.

## Consideraciones

No se afirma prueba en iPhone real ni seguimiento de posición 6DoF. La orientación es orbital y relativa. No hay analítica ni envío de sensores. Las cuatro referencias visuales mencionadas en el texto no llegaron como archivos de imagen. Se siguió su descripción escrita.

## Publicación

GitHub Actions completó instalación, validación del modelo, compilación, empaquetado y despliegue con éxito en la ejecución 46934498540. URL: https://josem-alejandro.github.io/humanIA/ .
