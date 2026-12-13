# Taller Índigo · Catálogo de denim (demo)

Catálogo web editorial para una boutique de pantalones y prendas de mezclilla Levi’s®: cortes, lavados, tallas W×L,
precios en MXN, un pedido de varias prendas que se arma en el sitio y se continúa por WhatsApp.

> **Demo:** productos, precios, existencias, dirección y teléfono son de muestra (`isDemo: true`, SKUs `DEMO-…`,
> etiqueta “Demo” en la interfaz y `[DEMO]` en el mensaje). Las ilustraciones son SVG generados localmente.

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
npm run art        # regenera las ilustraciones SVG demo en public/img/demo
npm run lint       # oxlint
```

## Estructura

```
src/
  config/            ← TODO lo editable del negocio
    store.ts         nombre, WhatsApp, horarios, dirección, modalidades, zonas, puntos de recolección, políticas
    catalog.ts       productos, lavados, tallas, precios, existencias, categorías y destacados
    fits.ts          guía de cortes (caída, tiro, silueta, consejos) y proporciones de silueta
  domain/            ← lógica pura, sin React (reutilizable en un panel admin o API)
    types.ts         modelos: Product, Variant, Size, CartLine, CheckoutData…
    catalog.ts       expansión de variantes/SKU, filtros, validación de selección, auditoría de catálogo
    cart.ts          agregar / sumar / restar / eliminar, resolución de líneas, subtotal
    storage.ts       persistencia versionada y tolerante a errores (localStorage inyectable)
    checkout.ts      validación de datos de entrega y de pedido especial
    whatsapp.ts      construcción de mensajes y URL wa.me (sin número → null, nunca inventa uno)
    format.ts        MXN, etiquetas de talla
  art/               geometría y generador de ilustraciones SVG 4:5 (frente, tejido/etiqueta, silueta)
  hooks/             useOrder (estado + persistencia), useFocusTrap (trampa de foco, Escape, retorno de foco)
  components/        Hero, FitGuide, Featured, Catalog, ProductModal, OrderDrawer, MessagePreview, SpecialOrder…
  styles/app.css     sistema visual (paleta, tipografía, layout mobile-first)
scripts/generate-art.ts
tests/               *.test.ts (node --test)
public/img/demo/     ilustraciones generadas
```

## Cómo reemplazar los datos de muestra por el inventario real

### 1. Datos de la tienda — `src/config/store.ts`

- `name`, `tagline`, `address`, `email`, `instagram`, `hours`.
- **`whatsapp`**: número del negocio. Acepta 10 dígitos mexicanos (`'5512345678'`, se antepone 52) o el número
  internacional completo (`'5215512345678'`). **Mientras esté vacío**, “Continuar por WhatsApp” muestra una vista
  previa del mensaje con botón “Copiar” y no abre ningún chat.
- `isDemo: false` quita la etiqueta Demo del encabezado.
- `deliveryModes`, `localZones`, `pickupPoints`, `shippingInfo` (envíos, entregas locales, política de cambios).
- `legal`: aviso de marcas en el pie de página.

### 2. Catálogo — `src/config/catalog.ts`

Cada producto define modelo, corte, tela (onzaje, composición, tiro), recomendación de ajuste, lavados y tallas.
Las variantes (lavado × talla) se expanden con un **SKU** y un **precio** por lavado:

```ts
product({
  id: '501-original',
  sku: '501',                      // → SKU DEMO-501-STW-3232 (prefijo-lavado-WL)
  modelCode: '501®', name: 'Original',
  category: 'rectos', kind: 'pant', fit: 'straight', fitLabel: 'Recto clásico',
  fabric: { weightOz: 12.5, composition: '100 % algodón', rise: 'Medio' },
  washes: [['stone', 1499], ['rinse', 1599]],   // lavado y precio MXN
  sizes: wlSizes([28, 30, 32, 34], [30, 32, 34]),
  …
})
```

Para pasar a inventario real:

1. Quita el prefijo `DEMO-` (en `product()` → `skuPrefix`) y pon `isDemo: false`.
2. Sustituye `demoStock()` por tu existencia real: `isAvailable: (washId, size) => …`, o reemplaza `variants` por un
   arreglo explícito `{ sku, washId, size, price, available }` exportado de tu punto de venta / hoja de cálculo.
3. Ejecuta `npm test`: la prueba de integridad (`auditCatalog`) detecta SKUs duplicados, precios inválidos o lavados
   inexistentes.

### 3. Fotos

Cada lavado tiene `images: { front, detail, silhouette }` (proporción **4:5**, p. ej. 1600×2000 px).

1. Copia tus fotos a `public/img/productos/` (JPG/WebP optimizados, ~200–300 KB).
2. En `washes()` de `catalog.ts`, reemplaza `demoArt(productId, k)` por tus rutas, p. ej.
   `{ front: '/img/productos/501-stone-frente.webp', detail: '…-detalle.webp', silhouette: '…-silueta.webp' }`.
3. Las imágenes se cargan con `loading="lazy"` y, si una falla, se muestra un respaldo vectorial.
   `npm run art` solo regenera rutas que empiezan por `/img/demo/`; nunca toca tus fotos.

### 4. Conectar a un panel o API

`src/domain/` no depende de React. Para leer el catálogo desde una API, devuelve `Product[]` con la misma forma y
pásalo a `filterProducts`, `resolveCart`, etc. `loadCart/saveCart` reciben cualquier objeto tipo `Storage`.

## Funcionalidad

- **Portada** con coreografía ligada al scroll: tipografía que se separa, marco editorial que se expande
  (`clip-path`) y revela la pieza protagonista con capas de profundidad; CTAs al catálogo y a la guía de cortes.
- **Guía de cortes** (501® / 511™ / 550™ / 568™): pestañas con indicador deslizante (`layoutId`), silueta que se
  transforma entre cortes sobre la referencia 501® punteada, caída, tiro, silueta, barras comparativas y consejo de talla.
- **Piezas icónicas** y **catálogo** con filtros por categoría (Rectos, Holgados/Baggy, Slim & Taper, Chamarras y otros)
  y filtro rápido por talla con existencia; entrada escalonada de tarjetas.
- **Detalle de producto**: galería de 3 vistas, tela, selector de lavado + talla W×L (tallas agotadas deshabilitadas),
  precio y SKU al instante, recomendación de ajuste, “Agregar a Tu pedido” y “Pedir solo este por WhatsApp”.
- **Tu pedido** (panel lateral): cantidades, eliminar, vaciar, subtotal en MXN, modalidad de entrega, ciudad/zona/CP
  (obligatorio para envío o entrega local), punto de recolección, fecha deseada, observaciones; el pedido se guarda
  en `localStorage` y se conserva tras abrir WhatsApp o recargar.
- **Pedido especial**: solicita un modelo, corte, lavado o talla fuera de existencia.
- **Accesibilidad**: navegación por teclado, trampa de foco en modales/paneles, cierre con Escape y retorno del foco,
  `aria-live` para precio y avisos, `prefers-reduced-motion` (portada estática, sin desplazamientos ni expansiones).
