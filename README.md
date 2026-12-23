# Taller Índigo · Catálogo Levi’s® × American Eagle

Catálogo web editorial con el inventario real de la **Colección Premium Levi’s® × American Eagle · Otoño 2026**
(`CATALOGO_DICIEMBRE.pdf`): 13 modelos, fotos reales por talla, pedido de varias prendas que se arma en el sitio y
se continúa por WhatsApp.

> **Vista previa:** los **precios están pendientes** (`null` → “Precio por confirmar”) y los datos de tienda
> (`src/config/store.ts`) siguen siendo de muestra. `CATALOG_IS_DEMO = true` muestra la etiqueta “Vista previa” y
> `[VISTA PREVIA]` en el mensaje de WhatsApp.

Stack: **React 19 + TypeScript + Vite**, **Motion** (`motion/react`) para animaciones, CSS moderno sin framework,
fuentes autoalojadas (`@fontsource`: Anton, Fraunces, IBM Plex Mono). Pruebas con el runner nativo `node --test`.

## Levantar el proyecto

Requisitos: **Node 22.18+** (recomendado Node 24; ejecuta TypeScript de forma nativa para pruebas y scripts).

```bash
npm install
npm run dev        # servidor local → http://localhost:5173
npm test           # pruebas de dominio (node --test)
npm run build      # verificación de tipos + build de producción en dist/
npm run preview    # sirve dist/ para revisar el build
npm run art        # regenera las siluetas de la guía de cortes en public/img/cortes (nunca toca public/img/productos)
npm run extract    # vuelve a extraer las fotos del PDF (requiere Python + pymupdf + pillow)
npm run lint       # oxlint
```

## Estructura

```
src/
  config/            ← TODO lo editable del negocio
    store.ts         nombre, WhatsApp, horarios, dirección, modalidades, zonas, puntos de recolección, políticas
    catalog.ts       PRECIOS (bloque único), productos, tallas con su foto, categorías y destacados
    fits.ts          guía de los 7 cortes reales y proporciones de silueta (ilustrativas)
    cuts.ts          ruta de la silueta de cada corte
  domain/            ← lógica pura, sin React (reutilizable en un panel admin o API)
    types.ts         modelos: Product, Variant, Size, CartLine, CheckoutData…
    catalog.ts       variantes/SKU por talla, filtros y grupos de talla, foto por talla, auditoría de catálogo
    cart.ts          agregar / sumar / restar / eliminar por SKU + tono, totales con precios pendientes
    storage.ts       persistencia versionada y tolerante a errores (localStorage inyectable)
    checkout.ts      validación de datos de entrega y de pedido especial
    whatsapp.ts      construcción de mensajes y URL wa.me (sin número → null, nunca inventa uno)
    format.ts        MXN, “Precio por confirmar”, etiquetas de talla (30x32, W30, T7, T.30)
  art/               geometría y siluetas SVG de los cortes
  hooks/             useOrder (estado + persistencia), useFocusTrap (trampa de foco, Escape, retorno de foco)
  components/        Hero, FitGuide, Featured, Catalog, ProductModal, OrderDrawer, MessagePreview, SpecialOrder…
  styles/app.css     sistema visual (paleta, tipografía, layout mobile-first)
scripts/extract-catalog.py   extrae las fotos del PDF → public/img/productos/*.webp
scripts/generate-art.ts      siluetas de cortes → public/img/cortes/*.svg
tests/               *.test.ts (node --test)
public/img/productos/  97 fotos reales (caballero-l32, caballero-l30, tallas-extra, dama, ae)
public/img/cortes/     siluetas generadas
```

## Cómo terminar de cargar los datos reales

### 1. Precios — `src/config/catalog.ts` → `PRICES`

Al inicio del archivo hay **un solo bloque** con el precio de cada modelo (MXN, entero). `null` = por confirmar:

```ts
export const PRICES = {
  '501-l32': 1499,   // ← precio confirmado por el cliente
  '511-l32': null,   // ← sigue “Precio por confirmar”
  …
}
```

El precio aplica a todas las tallas del modelo. Con algún precio pendiente, el pedido y el mensaje de WhatsApp
muestran “Por confirmar en chat” en el total (y el subtotal parcial de las piezas que sí tienen precio). Cuando estén
todos, cambia `CATALOG_IS_DEMO` a `false`. `npm test` rechaza precios ≤ 0 o con decimales.

### 2. Datos de la tienda — `src/config/store.ts`

- `name`, `tagline`, `address`, `email`, `instagram`, `hours`.
- **`whatsapp`**: número del negocio. Acepta 10 dígitos mexicanos (`'5512345678'`, se antepone 52) o el número
  internacional completo (`'5215512345678'`). **Mientras esté vacío**, “Continuar por WhatsApp” muestra una vista
  previa del mensaje con botón “Copiar” y no abre ningún chat.
- `isDemo: false` quita la etiqueta Demo del encabezado.
- `deliveryModes`, `localZones`, `pickupPoints`, `shippingInfo`, `legal`.

### 3. Fotos y tallas

Cada talla (`Variant`) tiene su foto real; al elegir talla en el detalle, la foto principal cambia a esa foto y se
puede ampliar (visor con zoom 2×, ←/→, Escape). Para reemplazar una foto, sobrescribe el `.webp` en
`public/img/productos/<línea>/` con el mismo nombre, o vuelve a extraer todo con
`python scripts/extract-catalog.py "CATALOGO_DICIEMBRE (1).pdf"`. Existencias: pasa `isAvailable` a `buildVariants`.

### 4. Conectar a un panel o API

`src/domain/` no depende de React. Para leer el catálogo desde una API, devuelve `Product[]` con la misma forma y
pásalo a `filterProducts`, `resolveCart`, etc. `loadCart/saveCart` reciben cualquier objeto tipo `Storage`.

## Funcionalidad

- **Portada** con coreografía ligada al scroll: tipografía que se separa, marco editorial que se expande
  (`clip-path`) y revela la pieza protagonista con capas de profundidad; CTAs al catálogo y a la guía de cortes.
- **Guía de cortes** con los 7 cortes reales (501 recto de botones, 514/505 recto de cierre, 511/512 slim entubado
  stretch, 527 bootcut, 721 skinny tiro alto, 515 acampanado, AE skinny stretch): silueta que se transforma sobre la
  referencia 501 punteada, barras comparativas y “Ver modelos de este corte”.
- **Piezas icónicas** y **catálogo** por línea (Caballero L32, Caballero L30, Tallas extra, Dama, American Eagle) y
  filtro de talla agrupado (Caballero W28–W50, Dama T3–T17, American Eagle T.28–T.40); entrada escalonada de tarjetas.
- **Detalle de producto**: foto real por talla (cambia al elegir talla), foto del modelo, galería (512), silueta del
  corte, visor ampliado accesible, campo opcional **Tono / preferencia** que viaja en el mensaje de WhatsApp,
  “Precio por confirmar”, SKU, “Agregar a Tu pedido” y “Pedir solo este por WhatsApp”.
- **Tu pedido** (panel lateral): cantidades, eliminar, vaciar, subtotal en MXN, modalidad de entrega, ciudad/zona/CP
  (obligatorio para envío o entrega local), punto de recolección, fecha deseada, observaciones; el pedido se guarda
  en `localStorage` y se conserva tras abrir WhatsApp o recargar.
- **Pedido especial**: solicita un modelo, corte, lavado o talla fuera de existencia.
- **Accesibilidad**: navegación por teclado, trampa de foco en modales/paneles, cierre con Escape y retorno del foco,
  `aria-live` para precio y avisos, `prefers-reduced-motion` (portada estática, sin desplazamientos ni expansiones).
