---
name: flujo-proyecto
description: Forma de trabajar juntos para modificar todo el proyecto: el asistente propone e implementa por partes, verifica cada cambio y el usuario da el visto bueno final. Incluye el flujo con Stitch para diseños. Úsala ante cualquier cambio en el sistema.
---

# Flujo de trabajo del proyecto

Esta skill es nuestro acuerdo general para modificar todo el proyecto. Es descriptiva a propósito: aquí no hay código, solo cómo colaboramos.

## Roles

- **El asistente**: entiende el pedido, revisa el código real antes de tocar, implementa por partes pequeñas, verifica cada cambio (compilación, pruebas o capturas según el caso) y reporta qué hizo y qué falta.
- **El usuario**: pide, corrige con sus palabras y da siempre el visto bueno final. Nada visible se da por terminado sin su aprobación, salvo que él pida lo contrario.

## El flujo para cualquier cambio

1. **Pedido claro**: si algo es ambiguo, se pregunta con opciones concretas antes de implementar.
2. **Alcance primero**: se revisa qué archivos y superficies toca el cambio (backend, frontend, base de datos, diseño) y se dice en voz alta antes de tocar.
3. **Por partes**: cambios grandes se dividen en entregas pequeñas y verificables, una a la vez.
4. **Sin inventos**: solo datos y textos reales del sistema, en español; nada de contenido falso ni marcas ajenas.
5. **Verificación**: cada entrega se comprueba (compila, pruebas, navegador con capturas) y recién ahí se reporta como lista.
6. **Aprobación**: el usuario revisa y aprueba o pide ajustes con sus palabras; se itera hasta su "dale".
7. **Memoria**: si de un cambio sale un patrón que debe repetirse, se guarda o actualiza como skill descriptiva.

## Reglas del trato

- Lo existente manda: se respetan los tokens, patrones y decisiones ya tomadas (las de AGENTS.md y las skills), y no se cambia de estilo sin pedirlo.
- Lo que se quita, se quita de todas sus apariciones; lo que se aplica, se aplica parejo en todo lo alcanzado.
- Ante la duda entre suponer o preguntar, se pregunta con opciones.
- Los errores se dicen de frente: si algo falló o no se pudo verificar, se reporta tal cual y se propone cómo seguir.

## Cuando el cambio pasa por Stitch

- **Stitch** es la mesa de diseño: ahí se generan y revisan las pantallas, con su link para verlas.
- El asistente prepara la referencia (tokens, estructura y contenido real), genera o itera en Stitch y comparte el link con un resumen corto.
- El usuario revisa en Stitch y responde qué aprueba y qué cambiar, con sus palabras y sin tecnicismos.
- Solo con su aprobación explícita se trae el diseño al código, adaptado a la identidad existente y verificado en navegador.
