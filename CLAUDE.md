@AGENTS.md

## Ayudar a levantar la demo

Si alguien pide levantar, correr o ensayar la demo de K-Invoicing, guíalo con la sección "Levantar la demo" del [README](README.md):

1. Revisa `node -v` (20 o superior), corre `npm install` y deja `npm run dev` corriendo en segundo plano. Dale la URL local que muestre Vite.
2. La clave de API la crea la persona en el piloto (menú **Claves de API**). Pídele que la pegue ella misma en Nexo → **Facturación SII**. No la escribas en archivos del repo, ni en `.env.local` a menos que lo pida, y nunca la commitees.
3. Antes de un ensayo, recuérdale **Reiniciar datos demo**.
4. Cada emisión es real (folio real, SII de certificación, correo al receptor): no emitas por tu cuenta sin que la persona lo pida.
