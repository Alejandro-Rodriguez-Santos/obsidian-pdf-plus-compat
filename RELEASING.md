# Preparar y publicar el fork

## Estado y autorización

El usuario autorizó explícitamente crear el repositorio **público** `Alejandro-Rodriguez-Santos/obsidian-pdf-plus-compat` y publicar **0.40.32-compat.1 como prerelease** para BRAT. No se autorizaron modificaciones de la bóveda activa ni de la configuración global.

Repositorio: https://github.com/Alejandro-Rodriguez-Santos/obsidian-pdf-plus-compat (fork nativo de GitHub). Release: https://github.com/Alejandro-Rodriguez-Santos/obsidian-pdf-plus-compat/releases/tag/0.40.32-compat.1. Al ser público, no necesita credenciales para instalar por BRAT, salvo los límites normales de peticiones de GitHub. Nunca incluir tokens en archivos ni copiar credenciales personales entre equipos.

## Versionado y comprobaciones

- Base upstream: tag `0.40.31`. Rama de trabajo: `compat/obsidian-1.13-hover-editor`.
- Primera versión del fork: `0.40.32-compat.1`, semver superior a la base pero marcada como variante no oficial. Incrementar el sufijo para revisiones del fork; no usar la numeración para aparentar releases oficiales.
- Mantener sincronizados `package.json`, `manifest.json`, `manifest-beta.json` y `versions.json`. `manifest-beta.json` se conserva por compatibilidad documental; BRAT moderno usa los assets de release.
- Conservar `LICENSE`, `THIRD_PARTY_LICENSES`, `FORK-NOTICE.md` y los créditos del PR #572. No cambiar atribución a una corrección «oficial» mientras no lo sea.
- El mínimo `1.5.8` y la disponibilidad móvil se heredan de upstream, no son una certificación de pruebas del fork en esas plataformas. La integración depende de API interna de Hover Editor, contrastada con 0.11.31.

```sh
npx --yes pnpm@10.11.0 install --frozen-lockfile
npx --yes pnpm@10.11.0 package:release
git diff --check
git status --short
```

Solo se empaqueta una lista explícita de archivos del plugin. Nunca añadir bóvedas, PDFs, `.obsidian`, `data.json`, backups, cachés ni tokens. El bundle lleva la licencia MIT porque BRAT no descarga los archivos de licencia auxiliares. Revisar también el diff y los avisos de terceros antes de publicar.

## Prueba manual pendiente (bóveda desechable)

Validación automatizada local realizada: **15 pruebas correctas**, lint sin errores, comprobación TypeScript y build de producción correctos. Tests/build/empaquetado ejecutados tanto con Node **26.13.0** como con **22.24.0**; el `main.js` generado resulta idéntico byte a byte entre ambos. Los checksums del candidato están en `.release/0.40.32-compat.1/SHA256SUMS`. Esto verifica el build en este entorno, no una garantía de UI o de reproducibilidad en todas las plataformas.

No usar una bóveda activa o sincronizada. Crear una bóveda de pruebas con una nota Markdown y un PDF de ejemplo no privado. Estos pasos están **pendientes**, no deben interpretarse como resultados obtenidos:

- [ ] Instalar los assets del candidato y Hover Editor 0.11.31; anotar versión exacta de Obsidian (objetivo: 1.15.1).
- [ ] Recorrer todas las secciones de ajustes de PDF++; comprobar Page preview habilitado y deshabilitado.
- [ ] Confirmar que, por defecto, una pestaña Markdown existente se reutiliza sin crear flotante.
- [ ] Activar la preferencia flotante y el auto-pegado; seleccionar texto PDF con la nota destino abierta en pestaña normal y comprobar **un solo pegado** en una flotante visible.
- [ ] Repetir con flotante ya abierta, verificar reutilización, cursor y foco; comprobar también nota cerrada y otra flotante de archivo diferente.
- [ ] Comprobar foco tras pegado activado/desactivado y edición al abrir; verificar que el texto persiste después de cerrar/reabrir la nota.
- [ ] Comprobar el cierre existente al perder foco, sin añadir cierre por salida de ratón.
- [ ] Desactivar Hover Editor: debe mostrarse un error y no pegar silenciosamente en otro lugar.
- [ ] Probar instalación desde BRAT en otra bóveda y verificar la versión/tag y ausencia de plugin duplicado. Este último paso requiere una release publicada.

La prueba automatizada carga las clases reales de workspace/copy con mocks del host. Para la consulta de Page preview extrae el método original con AST; no ejecuta el panel de ajustes completo. No cubre renderizado, ventanas secundarias, interacción real con PDF, móviles, sincronización ni todas las combinaciones de plugins.

## Publicar solo tras confirmación

1. Crear el repositorio confirmado en la cuenta autorizada, conservando el historial Git y los avisos. Un fork nativo de GitHub es siempre público si el upstream lo es; si se elige privado, crear un repositorio independiente con este historial y atribución.
2. En esta copia local el remoto `upstream` debe ser de solo lectura y `origin` debe apuntar **exclusivamente al repositorio confirmado**. Comprobar `git remote -v` antes de cualquier push. No hacer push a RyotaUshio.
3. Establecer esta rama como rama predeterminada del nuevo repositorio. Activar Actions en el fork si GitHub los deja deshabilitados.
4. Hacer push de la rama y del tag exacto `0.40.32-compat.1` sobre el commit revisado. El workflow solo acepta tags `*-compat.*`, ejecuta tests y build con lockfile congelado y prepara una **release en borrador marcada prerelease**.
5. Revisar los assets, sus checksums y la nota de versión. El título, tag y versión de `manifest.json` deben coincidir exactamente. Publicar el borrador únicamente con autorización de publicación, manteniéndolo como prerelease. No subir solo un zip: BRAT necesita los assets individuales `main.js`, `manifest.json` y `styles.css`.
6. Completar la prueba real de BRAT en una bóveda aparte; actualizar el estado del README/changelog con los resultados, sin datos privados.

No usar el script heredado `./release`: asume el proceso de upstream, cambia de rama y hace pushes. Este fork usa `package:release` (local) y el workflow explícito.

Fuentes consultadas:
- [Guía oficial de BRAT para desarrolladores](https://github.com/TfTHacker/obsidian42-brat/blob/main/BRAT-DEVELOPER-GUIDE.md)
- [Implementación de instalación de BRAT](https://github.com/TfTHacker/obsidian42-brat/blob/main/src/features/BetaPlugins.ts)
- [API spawnPopover de Hover Editor 0.11.31](https://github.com/nothingislost/obsidian-hover-editor/blob/0.11.31/src/main.ts)
- [Ciclo onShow/hide de Hover Editor 0.11.31](https://github.com/nothingislost/obsidian-hover-editor/blob/0.11.31/src/popover.ts)
