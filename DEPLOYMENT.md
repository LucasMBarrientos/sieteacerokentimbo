# Despliegue rápido — 7 a 0

Opciones recomendadas:

A) Deploy completo en Render (recomendado)

- Crea un repositorio en GitHub y sube todo el código (rama `main`).
- En Render: "New" → "Web Service" → conecta tu repo de GitHub.
- Render detectará `render.yaml`; si no, crea un servicio con:
  - Environment: `Python`
  - Build command: `pip install -r requirements.txt`
  - Start command: `uvicorn backend.app:app --host 0.0.0.0 --port $PORT`
  - Health check path: `/health`
- El servicio servirá la API y el frontend estático desde `frontend/`.

B) Frontend en GitHub Pages + Backend en Render (alternativa)

- Subir repo a GitHub.
- En GitHub → Settings → Pages → Seleccionar rama (`main`) y carpeta `/` (o `/docs` si usas `docs/`).
- En Render desplegar solo el backend (seguir A pero, si quieres, solo seleccionar la carpeta `backend`).
- Si usas Pages, actualiza las llamadas `fetch()` en el frontend para apuntar a la URL pública del backend en Render (o dejar rutas relativas si sirves desde el mismo dominio).

C) Probar localmente

Windows (PowerShell):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate
pip install -r requirements.txt
uvicorn backend.app:app --reload --host 127.0.0.1 --port 8000
``` 

Después abre `http://127.0.0.1:8000/` para ver el frontend, y `http://127.0.0.1:8000/teams` para la API.

Notas:
- El backend ya expone CORS con `allow_origins=["*"]`, por lo que el frontend puede consumir la API desde otros orígenes.
- `render.yaml` ya está configurado para desplegar el servicio Python con `uvicorn`.

Si quieres, puedo:
- Preparar un `GitHub Actions` que despliegue automáticamente (opcional).
- Generar un `.gitignore` o ajustar ramas/archivos antes del push.

Automatización incluida (qué hice por vos)

- Añadí workflows de GitHub Actions:
  - `.github/workflows/deploy-frontend-pages.yml` — publica `frontend/` en GitHub Pages cuando pushes a `main`.
  - `.github/workflows/deploy-backend-render.yml` — dispara un deploy en Render vía API cuando cambian archivos del `backend`.

Qué tenés que hacer (mínimo esfuerzo)

1. Crear un repositorio en GitHub y subir/`git push` todo el contenido de esta carpeta (rama `main`).
2. En el repo GitHub → Settings → Secrets → Actions, añadir dos secrets:
   - `RENDER_API_KEY` — tu API key de Render (Create → Account Settings → API Keys).
   - `RENDER_SERVICE_ID` — el ID del servicio en Render (lo podés obtener en la URL del servicio o en la UI de Render).
3. (Opcional) Si preferís que Render controle deploys automáticamente sin la API, en Render conecta el repo GitHub (UI) y activa Auto-Deploy — en ese caso no necesitás `RENDER_SERVICE_ID`/API key, pero la workflow queda como respaldo.

Una vez completado lo anterior y hagas `git push` a `main`:
- GitHub Actions publicará `frontend/` en GitHub Pages (URL: `https://<tu-usuario>.github.io/<tu-repo>/`).
- La workflow `deploy-backend-render.yml` intentará disparar un deploy en Render (usa los secrets).

Si querés, puedo:
- Generar y ejecutar los comandos `git` y crear el repo por vos si me das acceso (no lo tengo), o darte los comandos exactos para que pegues en tu terminal.
- Preparar un pequeño script de verificación que chequea que la URL pública responde (añadir secret `RENDER_SERVICE_URL` opcional).

