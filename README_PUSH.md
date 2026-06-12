# Pasos mínimos para subir y activar despliegues

1) Crear repo en GitHub (desde la web) y clonar o configurar remoto.

2) En tu máquina, ejecutar (PowerShell):

```powershell
cd C:\sieteacerokentimbo
git init
git add .
git commit -m "Initial commit: setup for Render + Pages"
git branch -M main
git remote add origin https://github.com/<TU_USUARIO>/<TU_REPO>.git
git push -u origin main
```

3) En GitHub → Settings → Secrets → Actions, crear dos secrets:

- `RENDER_API_KEY` = (tu API key de Render)
- `RENDER_SERVICE_ID` = (ID del servicio en Render)

4) Hacé otro push si necesitás (por ejemplo cambiar algo). Las Actions se ejecutarán automáticamente.

Si querés, pegá tu nombre de repo aquí y te doy el comando exacto con la URL remota ya puesta.
