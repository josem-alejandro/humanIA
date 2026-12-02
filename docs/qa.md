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

## Revisión de diseño y contenido

- Siete párrafos del ensayo comparados literalmente con el DOCX; texto íntegro y referencia conservada.
- Nombre y biografía con Loja, Ecuador, Marketing y Administración de Empresas, confirmados por el usuario.
- Diez fotografías originales convertidas a WebP sin retoque artístico; ampliación y navegación de galería verificadas en Chrome.
- Video original reconocido por el navegador: 1920 × 1080, 19,28 segundos, sin error de decodificación.
- Nombre separado del área del modelo: sin intersección entre sus cajas en 320, 375, 390, 430, 768, 1024, 1440 y 1920 px. Sin desbordamiento horizontal de página.
- Cambio de tema claro/oscuro conserva el modelo y el giro.
- Giro automático activado explícitamente con movimiento reducido. La preferencia no bloquea el control.
- Sin pie de página ni puntos decorativos en enlaces.

## Interacción facial y participación

- Pruebas automáticas de calibración estable, zona muerta, eje reflejado, rechazo de saltos, límites angulares, cercanía relativa y recalibración: pasan.
- TypeScript y build Vite de producción: pasan. Modelo original: cero errores y cero advertencias glTF.
- MediaPipe procesa un retrato oficial de prueba en Chrome. Puntos y aristas reales alineados con el rostro, desaturación, disolución espacial, apagado de cámara antes de la reflexión, reinicio y vista previa opcional comprobados.
- La cámara física del usuario no se ha activado durante estas pruebas. El retrato de prueba está marcado y solo se habilita en desarrollo; no se incluye en el build público.
- Procesamiento local, recursos del mismo origen y limpieza de pistas al terminar, salir o cambiar de pestaña. No se guardan ni transmiten imágenes o coordenadas.
- El texto de participación se limita a 48 caracteres, se ajusta por palabras y se coloca sobre el monitor. Se conserva la frase completa en la interfaz accesible.
- Galería con tres recorridos para bucle continuo; las copias son decorativas para lectores de pantalla. Acumulador de píxeles para que la deriva funcione también en navegadores que redondean scrollLeft.
- Queda como comprobación física: cámara y movimientos reales de cabeza, permisos de Safari/iPhone, sensores y orientación nativa de dispositivos móviles. La emulación de tamaño no sustituye esas pruebas.
