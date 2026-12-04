/* Catálogo de gaseosas del mercado peruano (prototipo).
   Precios referenciales de bodega en Lima; cada bodega los ajusta.
   ref: true = la foto es de otra presentación de la misma marca. */
(function () {
  const I = f => 'img/productos/' + (f.includes('.') ? f : f + '.jpg');
  // [sku, marca, nombre, tamaño, envase, costo, precio, foto, código de barras, ref]
  const L = [
    ['ik-lata', 'Inca Kola', 'Inca Kola lata', '355 ml', 'Lata', 2.30, 3.00, 'inca-kola-lata-355.webp', '49000009866', false],
    ['ik-500', 'Inca Kola', 'Inca Kola personal', '500 ml', 'Botella', 2.00, 2.50, 'inca-kola-500.webp', '', false],
    ['ik-600', 'Inca Kola', 'Inca Kola personal', '600 ml', 'Botella', 2.30, 3.00, 'inca-kola-600.webp', '7750182006088', false],
    ['ik-1l', 'Inca Kola', 'Inca Kola', '1 L', 'Botella', 3.60, 4.50, 'inca-kola-1l.webp', '7750182003339', false],
    ['ik-15l', 'Inca Kola', 'Inca Kola', '1.5 L', 'Botella', 5.00, 6.00, 'inca-kola-1-5l.webp', '7750236016711', false],
    ['ik-225l', 'Inca Kola', 'Inca Kola', '2.25 L', 'Botella', 6.70, 8.00, 'inca-kola-2-25l.webp', '7750236000246', false],
    ['ik-25l', 'Inca Kola', 'Inca Kola', '2.5 L', 'Botella', 7.30, 8.80, 'inca-kola-2-5l.webp', '7750182007474', false],
    ['ik-3l', 'Inca Kola', 'Inca Kola', '3 L', 'Botella', 8.80, 10.50, 'inca-kola-3l.webp', '7750182001243', false],
    ['iksa-500', 'Inca Kola', 'Inca Kola Sin Azúcar', '500 ml', 'Botella', 2.00, 2.50, 'inca-kola-sin-azucar-500.webp', '7750182003322', false],
    ['iksa-600', 'Inca Kola', 'Inca Kola Sin Azúcar', '600 ml', 'Botella', 2.30, 3.00, 'inca-kola-sin-azucar-600.webp', '7750182007412', false],
    ['iksa-1l', 'Inca Kola', 'Inca Kola Sin Azúcar', '1 L', 'Botella', 3.60, 4.50, 'inca-kola-sin-azucar-1l.webp', '7750182005463', false],
    ['iksa-15l', 'Inca Kola', 'Inca Kola Sin Azúcar', '1.5 L', 'Botella', 5.00, 6.00, 'inca-kola-sin-azucar-1-5l.webp', '7750182001809', false],
    ['iksa-225l', 'Inca Kola', 'Inca Kola Sin Azúcar', '2.25 L', 'Botella', 6.70, 8.00, 'inca-kola-sin-azucar-2-25l.webp', '7750182003933', false],

    ['cc-lata', 'Coca-Cola', 'Coca-Cola lata', '355 ml', 'Lata', 2.30, 3.00, 'coca-cola-lata', '', true],
    ['cc-500', 'Coca-Cola', 'Coca-Cola personal', '500 ml', 'Botella', 2.00, 2.50, 'coca-cola-500', '7750182155656', false],
    ['cc-600', 'Coca-Cola', 'Coca-Cola', '600 ml', 'Botella', 2.30, 3.00, 'coca-cola-500', '', true],
    ['cc-1l', 'Coca-Cola', 'Coca-Cola', '1 L', 'Botella', 3.60, 4.50, 'coca-cola-1l', '5449000131881', false],
    ['cc-15l', 'Coca-Cola', 'Coca-Cola', '1.5 L', 'Botella', 5.00, 6.00, 'coca-cola-1l', '', true],
    ['cc-225l', 'Coca-Cola', 'Coca-Cola', '2.25 L', 'Botella', 6.70, 8.00, 'coca-cola-225l', '7750182000796', false],
    ['cc-3l', 'Coca-Cola', 'Coca-Cola', '3 L', 'Botella', 8.80, 10.50, 'coca-cola-3l', '', true],
    ['ccsa-300', 'Coca-Cola', 'Coca-Cola Sin Azúcar', '300 ml', 'Botella', 1.10, 1.50, 'coca-cola-sa-300', '7750182003827', false],
    ['ccsa-500', 'Coca-Cola', 'Coca-Cola Sin Azúcar', '500 ml', 'Botella', 2.00, 2.50, 'coca-cola-sa-500', '7750182000697', false],
    ['ccsa-15l', 'Coca-Cola', 'Coca-Cola Sin Azúcar', '1.5 L', 'Botella', 5.00, 6.00, 'coca-cola-sa-15l', '7750182000703', false],

    ['sp-500', 'Sprite', 'Sprite', '500 ml', 'Botella', 1.90, 2.50, 'sprite-500', '7750182000321', false],
    ['sp-15l', 'Sprite', 'Sprite', '1.5 L', 'Botella', 4.50, 5.50, 'sprite-3l', '', true],
    ['sp-3l', 'Sprite', 'Sprite', '3 L', 'Botella', 7.80, 9.50, 'sprite-3l', '7750182000222', false],

    ['pp-lata', 'Pepsi', 'Pepsi lata', '355 ml', 'Lata', 1.90, 2.50, 'pepsi-lata', '', true],
    ['pp-500', 'Pepsi', 'Pepsi personal', '500 ml', 'Botella', 1.50, 2.00, 'pepsi-500', '', true],
    ['pp-15l', 'Pepsi', 'Pepsi', '1.5 L', 'Botella', 3.80, 4.80, 'pepsi-500', '', true],
    ['pp-3l', 'Pepsi', 'Pepsi', '3 L', 'Botella', 6.50, 8.00, 'pepsi-500', '', true],

    ['7up-500', '7Up', '7Up personal', '500 ml', 'Botella', 1.50, 2.00, '7up-500', '', true],
    ['7up-15l', '7Up', '7Up', '1.5 L', 'Botella', 3.80, 4.80, '7up-500', '', true],
    ['7up-3l', '7Up', '7Up', '3 L', 'Botella', 6.50, 8.00, '7up-500', '', true],
    ['7up-vidrio', '7Up', '7Up vidrio', '296 ml', 'Vidrio retornable', 0.90, 1.30, '7up-vidrio', '', true],

    ['fk-500', 'Fanta', 'Fanta Kola Inglesa', '500 ml', 'Botella', 1.90, 2.50, 'fanta-kola-inglesa-500', '7750182002363', false],
    ['gb-450', 'Guaraná', 'Guaraná Backus', '450 ml', 'Botella', 1.30, 1.80, 'guarana-450', '7753749003186', false],
    ['kr-3l', 'Kola Real', 'Kola Real', '3 L', 'Botella', 4.80, 6.00, 'kola-real-3l', '7751731000960', false],
    ['big-400', 'Big Cola', 'Big Cola', '400 ml', 'Botella', 0.80, 1.20, 'big-cola-400', '7750670014250', false],
  ];
  window.CASERITO_CATALOGO = L.map(([sku, brand, name, size, envase, cost, price, foto, barcode, ref]) => ({
    sku, brand, name, size, envase, cost, price, img: I(foto), barcode, ref, cat: 'Gaseosas',
  }));
  window.CASERITO_MARCAS = ['Inca Kola', 'Coca-Cola', 'Sprite', 'Pepsi', '7Up', 'Fanta', 'Guaraná', 'Kola Real', 'Big Cola'];
})();
