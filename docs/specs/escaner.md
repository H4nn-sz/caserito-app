# Escanear código de barras (issue #7)

**Para qué:** vender y registrar mercadería sin buscar el producto en la pantalla.

## Dónde
- **Vender:** botón *Escanear* junto al buscador. Cada código leído suma 1 a la canasta (pitido + vibración).
  La cámara sigue abierta para escanear varios seguidos; abajo se ve la lista y el total. *Cobrar* lleva al cobro de siempre.
- **Inventario:** chip *Escanear*. Al leer un código abre *Llegó mercadería* con ese producto ya elegido.

## Si el código no está en la lista del bodeguero
1. Si está en el **catálogo de gaseosas** (139 productos con código real de las tiendas): muestra el producto con foto y
   ofrece *Agregar a mi lista* (con precio sugerido, stock 0) y luego *Registrar mercadería*.
2. Si no: ofrece *Crear producto con este código* (formulario de producto con el código ya puesto).
Nunca se inventa un producto.

## Reglas
- Mismo código seguido = 1 unidad. Para sumar otra igual se aparta la cámara y se vuelve a enfocar.
- No se vende más del stock (mismo aviso que al tocar el producto).
- **Sin internet:** usa el lector del celular (`BarcodeDetector`). Si el celular no lo tiene (iPhone, PC),
  aparece solo la caja *Escribe el código*: sirve para escribirlo o para un lector USB/Bluetooth.
- La cámara se apaga al cerrar la hoja. No se guardan imágenes.

## Datos
Usa el campo `barcode` del producto (ya está en `docs/modelo-datos.md`). Se compara normalizado: solo dígitos,
UPC-A de 12 dígitos = EAN-13 con 0 adelante.
