# Instrucciones para IAs (Claude y otros asistentes)

Este proyecto (Yasta) utiliza la carpeta `docs/` como una bóveda de Obsidian para mantener todo el contexto, decisiones y arquitectura centralizados.

## Reglas de Trabajo
1. **Antes de empezar a trabajar**: Lee siempre `docs/00-Inicio.md` y `docs/contexto/Estado-actual.md` para entender en qué estado se encuentra el proyecto.
2. **Al terminar un cambio relevante o sesión de trabajo**: DEBES invocar al agente documentador para actualizar la bóveda.
   - El agente documentador está definido en `.claude/agents/documentador.md`.
   - Instruye al documentador para actualizar la bitácora, el estado actual, y cualquier ADR o documento de arquitectura modificado.
3. Todo el código debe escribirse en español en cuanto a documentación (comentarios) y nombres en inglés/snake_case para la base de datos (según convenciones).
4. El nombre del producto es **Yasta**. Nunca uses nombres antiguos del repositorio.

## Mantenimiento de la Bóveda
- Mantén siempre los wikilinks (e.g., `[[Nombre-de-nota]]`) y el frontmatter (YAML) actualizados.
- Todo en markdown puro y estándar.
