# ControlX

Tu teléfono como mando para jugar en el navegador del PC. Varios teléfonos a la vez (Jugador 1, 2, 3…).

## Cómo se usa
1. En el PC: descarga e instala **ControlX** desde la página web. Al abrirlo muestra un código (ej. `52C-JC4F`).
2. En el teléfono (mismo WiFi): abre la página web y escribe el código.
3. Abre tu juego en el navegador del PC y haz clic en él. El mando envía las teclas a esa ventana.

## Carpetas
- `web/` – página web (se publica en Vercel) con el instalador para descargar.
- `pc/ControlPC.cs` – programa de Windows: servidor web + WebSocket, pulsa teclas con `SendInput`, muestra el código.
- `pc/control.html` – el mando que se abre en el teléfono (va dentro del .exe).
- `instalador/` – scripts del instalador.
- `pc/compilar.ps1` – compila `dist/ControlX.exe` y `dist/ControlX-Instalador.exe` (y lo copia a `web/`).

## Compilar
No necesita nada instalado, usa el compilador de C# y IExpress que trae Windows:

```powershell
powershell -ExecutionPolicy Bypass -File pc\compilar.ps1
```

## El código
Es la IP local del PC (4 bytes) escrita en base 32 (`23456789ABCDEFGHJKLMNPQRSTUVWXYZ`), 7 caracteres.
La página web lo convierte de vuelta en la IP y abre `http://IP:8765/` en el teléfono.
