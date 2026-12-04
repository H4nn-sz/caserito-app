/* Catálogo de gaseosas del mercado peruano.
   GENERADO por tools/catalogo/escribir_js.py — no editar a mano.
   Fuente: sección Gaseosas de Plaza Vea, Wong, Metro y Makro (03/12/2026); ver docs/catalogo/README.md.
   Entra solo lo que se vende en 2 o más de esas tiendas.
   precio = precio más bajo del súper por unidad; costo = precio por unidad en paquete (Makro u otro).
   costoEstimado: true = no hay paquete con precio, el costo es el 80 % del precio. */
(function () {
  const I = f => f ? 'img/productos/' + f : '';
  // [sku, marca, nombre, tamaño, envase, costo, precio, foto, código de barras, costoEstimado, tiendas]
  const L = [
    ['ik-500', 'Inca Kola', 'Inca Kola', '500 ml', 'Botella', 3.00, 3.60, 'inca-kola-500.webp', '', false, 'makro,plazavea'],
    ['ik-600', 'Inca Kola', 'Inca Kola', '600 ml', 'Botella', 3.00, 3.80, 'inca-kola-600.webp', '7750182006088', false, 'makro,metro,plazavea,wong'],
    ['ik-1l', 'Inca Kola', 'Inca Kola', '1 L', 'Botella', 4.40, 4.90, 'inca-kola-1l.webp', '7750182003339', false, 'makro,metro,plazavea,wong'],
    ['ik-15l', 'Inca Kola', 'Inca Kola', '1.5 L', 'Botella', 6.45, 7.50, 'inca-kola-1-5l.webp', '7750236016711', false, 'makro,metro,plazavea,wong'],
    ['ik-225l', 'Inca Kola', 'Inca Kola', '2.25 L', 'Botella', 8.20, 9.00, 'inca-kola-2-25l.webp', '7750236000246', false, 'makro,metro,plazavea,wong'],
    ['ik-25l', 'Inca Kola', 'Inca Kola', '2.5 L', 'Botella', 9.30, 10.20, 'inca-kola-2-5l.webp', '7750182007474', false, 'makro,plazavea'],
    ['ik-3l', 'Inca Kola', 'Inca Kola', '3 L', 'Botella', 12.20, 12.40, 'inca-kola-3l.webp', '7750182001243', false, 'makro,metro,plazavea,wong'],
    ['inca-kola-vidrio-300-ml', 'Inca Kola', 'Inca Kola', '300 ml', 'Vidrio', 2.30, 2.90, '', '', false, 'makro,plazavea'],
    ['ik-lata', 'Inca Kola', 'Inca Kola', '355 ml', 'Lata importada', 5.52, 6.90, 'inca-kola-lata-355.webp', '49000009866', true, 'metro,plazavea,wong'],
    ['inca-kola-sin-azucar-300-ml', 'Inca Kola', 'Inca Kola Sin azúcar', '300 ml', 'Botella', 1.15, 1.40, '', '', false, 'makro,metro,plazavea,wong'],
    ['iksa-500', 'Inca Kola', 'Inca Kola Sin azúcar', '500 ml', 'Botella', 3.00, 3.60, 'inca-kola-sin-azucar-500.webp', '7750182003322', false, 'makro,plazavea'],
    ['iksa-600', 'Inca Kola', 'Inca Kola Sin azúcar', '600 ml', 'Botella', 2.82, 3.80, 'inca-kola-sin-azucar-600.webp', '7750182006194', false, 'makro,metro,plazavea,wong'],
    ['iksa-1l', 'Inca Kola', 'Inca Kola Sin azúcar', '1 L', 'Botella', 4.83, 4.90, 'inca-kola-sin-azucar-1l.webp', '7750182005463', false, 'makro,metro,plazavea,wong'],
    ['iksa-15l', 'Inca Kola', 'Inca Kola Sin azúcar', '1.5 L', 'Botella', 5.82, 7.50, 'inca-kola-sin-azucar-1-5l.webp', '7750182001809', false, 'makro,metro,plazavea,wong'],
    ['iksa-225l', 'Inca Kola', 'Inca Kola Sin azúcar', '2.25 L', 'Botella', 7.20, 9.00, 'inca-kola-sin-azucar-2-25l.webp', '7750182003933', true, 'makro,metro,plazavea,wong'],

    ['cc-500', 'Coca-Cola', 'Coca-Cola', '500 ml', 'Botella', 3.00, 3.60, 'coca-cola-500-ml.webp', '7750182155656', false, 'makro,plazavea'],
    ['cc-600', 'Coca-Cola', 'Coca-Cola', '600 ml', 'Botella', 3.00, 3.80, 'coca-cola-600-ml.webp', '7750182006095', false, 'makro,metro,plazavea,wong'],
    ['cc-1l', 'Coca-Cola', 'Coca-Cola', '1 L', 'Botella', 4.40, 4.90, 'coca-cola-1-l.webp', '7750182001236', false, 'makro,metro,plazavea,wong'],
    ['cc-15l', 'Coca-Cola', 'Coca-Cola', '1.5 L', 'Botella', 6.45, 7.50, 'coca-cola-1-5-l.webp', '7750182102766', false, 'makro,metro,plazavea,wong'],
    ['cc-225l', 'Coca-Cola', 'Coca-Cola', '2.25 L', 'Botella', 8.20, 9.00, 'coca-cola-2-25-l.webp', '7750182000796', false, 'makro,metro,plazavea,wong'],
    ['coca-cola-2-5-l', 'Coca-Cola', 'Coca-Cola', '2.5 L', 'Botella', 9.30, 10.20, 'coca-cola-2-5-l.webp', '7750182001687', false, 'makro,plazavea'],
    ['cc-3l', 'Coca-Cola', 'Coca-Cola', '3 L', 'Botella', 12.20, 12.40, 'coca-cola-3-l.webp', '7750182001250', false, 'makro,metro,plazavea,wong'],
    ['coca-cola-lata-350-ml', 'Coca-Cola', 'Coca-Cola', '350 ml', 'Lata importada', 5.52, 6.90, 'coca-cola-lata-importada-350-ml.webp', '2050044381229', true, 'metro,plazavea,wong'],
    ['cc-lata', 'Coca-Cola', 'Coca-Cola', '355 ml', 'Lata importada', 5.80, 6.90, 'coca-cola-lata-importada-355-ml.webp', '67000010118', false, 'makro,metro,wong'],
    ['coca-cola-cherry-lata-355-ml', 'Coca-Cola', 'Coca-Cola Cherry', '355 ml', 'Lata importada', 5.52, 6.90, 'coca-cola-cherry-lata-importada-355-ml.webp', '49000000504', true, 'metro,wong'],
    ['ccsa-300', 'Coca-Cola', 'Coca-Cola Sin azúcar', '300 ml', 'Botella', 1.15, 1.40, '', '', false, 'makro,metro,plazavea,wong'],
    ['ccsa-500', 'Coca-Cola', 'Coca-Cola Sin azúcar', '500 ml', 'Botella', 3.00, 3.60, 'coca-cola-sin-azucar-500-ml.webp', '7750182000697', false, 'makro,plazavea'],
    ['coca-cola-sin-azucar-600-ml', 'Coca-Cola', 'Coca-Cola Sin azúcar', '600 ml', 'Botella', 2.82, 3.80, 'coca-cola-sin-azucar-600-ml.webp', '7750182006200', false, 'makro,metro,plazavea,wong'],
    ['coca-cola-sin-azucar-1-l', 'Coca-Cola', 'Coca-Cola Sin azúcar', '1 L', 'Botella', 4.83, 4.90, 'coca-cola-sin-azucar-1-l.webp', '7750182005456', false, 'makro,metro,plazavea,wong'],
    ['ccsa-15l', 'Coca-Cola', 'Coca-Cola Sin azúcar', '1.5 L', 'Botella', 6.45, 7.50, 'coca-cola-sin-azucar-1-5-l.webp', '7750182000703', false, 'makro,metro,plazavea,wong'],
    ['coca-cola-sin-azucar-2-25-l', 'Coca-Cola', 'Coca-Cola Sin azúcar', '2.25 L', 'Botella', 7.20, 9.00, 'coca-cola-sin-azucar-2-25-l.webp', '7750182003919', true, 'makro,metro,plazavea,wong'],
    ['coca-cola-sin-azucar-lata-350-ml', 'Coca-Cola', 'Coca-Cola Sin azúcar', '350 ml', 'Lata importada', 5.20, 6.50, 'coca-cola-sin-azucar-lata-importada-350-ml.webp', '2050044381212', true, 'metro,plazavea,wong'],
    ['coca-cola-sin-azucar-lata-355-ml', 'Coca-Cola', 'Coca-Cola Sin azúcar', '355 ml', 'Lata importada', 5.52, 6.90, 'coca-cola-sin-azucar-lata-importada-355-ml.webp', '49000042566', true, 'metro,wong'],
    ['coca-cola-vainilla-lata-355-ml', 'Coca-Cola', 'Coca-Cola Vainilla', '355 ml', 'Lata importada', 5.52, 6.90, 'coca-cola-vainilla-lata-importada-355-ml.webp', '49000003659', true, 'metro,plazavea,wong'],

    ['sp-500', 'Sprite', 'Sprite', '500 ml', 'Botella', 2.08, 2.70, 'sprite-500-ml.webp', '7750182000321', false, 'makro,metro,plazavea,wong'],
    ['sprite-2-25-l', 'Sprite', 'Sprite', '2.25 L', 'Botella', 4.96, 6.20, 'sprite-2-25-l.webp', '7750182187848', true, 'makro,metro,plazavea,wong'],
    ['sp-3l', 'Sprite', 'Sprite', '3 L', 'Botella', 4.72, 5.90, 'sprite-3-l.webp', '7750182000222', true, 'makro,metro,plazavea,wong'],
    ['sprite-lata-350-ml', 'Sprite', 'Sprite', '350 ml', 'Lata importada', 5.52, 6.90, 'sprite-lata-importada-350-ml.webp', '2050044381243', true, 'metro,plazavea,wong'],
    ['sprite-lata-355-ml', 'Sprite', 'Sprite', '355 ml', 'Lata importada', 5.80, 6.90, 'sprite-lata-importada-355-ml.webp', '49000001327', false, 'makro,metro,wong'],
    ['sprite-cereza-chill-lata-355-ml', 'Sprite', 'Sprite Cereza chill', '355 ml', 'Lata importada', 5.52, 6.90, 'sprite-cereza-chill-lata-importada-355-ml.webp', '49000555318', true, 'metro,wong'],

    ['fanta-fresa-lata-355-ml', 'Fanta', 'Fanta Fresa', '355 ml', 'Lata importada', 5.52, 6.90, 'fanta-fresa-lata-importada-355-ml.webp', '49000014266', true, 'metro,wong'],
    ['fk-500', 'Fanta', 'Fanta Kola inglesa', '500 ml', 'Botella', 2.25, 2.70, 'fanta-kola-inglesa-500-ml.webp', '7750182002363', false, 'makro,metro,plazavea,wong'],
    ['fanta-kola-inglesa-2-25-l', 'Fanta', 'Fanta Kola inglesa', '2.25 L', 'Botella', 4.96, 6.20, 'fanta-kola-inglesa-2-25-l.webp', '7750182005609', true, 'makro,metro,plazavea,wong'],
    ['fanta-kola-inglesa-3-l', 'Fanta', 'Fanta Kola inglesa', '3 L', 'Botella', 4.72, 5.90, 'fanta-kola-inglesa-3-l.webp', '7750182002394', true, 'makro,metro,plazavea,wong'],
    ['fanta-naranja-500-ml', 'Fanta', 'Fanta Naranja', '500 ml', 'Botella', 2.08, 2.70, 'fanta-naranja-500-ml.webp', '7750182220378', false, 'makro,metro,plazavea,wong'],
    ['fanta-naranja-2-25-l', 'Fanta', 'Fanta Naranja', '2.25 L', 'Botella', 4.96, 6.20, 'fanta-naranja-2-25-l.webp', '7750182132138', true, 'makro,metro,plazavea,wong'],
    ['fanta-naranja-3-l', 'Fanta', 'Fanta Naranja', '3 L', 'Botella', 4.72, 5.90, 'fanta-naranja-3-l.webp', '7750182495301', true, 'makro,metro,plazavea,wong'],
    ['fanta-naranja-lata-350-ml', 'Fanta', 'Fanta Naranja', '350 ml', 'Lata importada', 5.52, 6.90, 'fanta-naranja-lata-importada-350-ml.webp', '7801610002193', true, 'metro,plazavea,wong'],
    ['fanta-naranja-lata-355-ml', 'Fanta', 'Fanta Naranja', '355 ml', 'Lata importada', 5.80, 6.90, 'fanta-naranja-lata-importada-355-ml.webp', '67000011559', false, 'makro,metro,wong'],
    ['fanta-pina-lata-355-ml', 'Fanta', 'Fanta Piña', '355 ml', 'Lata importada', 5.52, 6.90, 'fanta-pina-lata-importada-355-ml.webp', '67000011061', true, 'metro,wong'],
    ['fanta-uva-300-ml', 'Fanta', 'Fanta Uva', '300 ml', 'Botella', 1.20, 2.20, 'fanta-uva-300-ml.webp', '7750182009119', false, 'makro,plazavea'],
    ['fanta-uva-500-ml', 'Fanta', 'Fanta Uva', '500 ml', 'Botella', 2.60, 2.70, 'fanta-uva-500-ml.webp', '7750182009126', false, 'makro,metro,plazavea,wong'],
    ['fanta-uva-lata-355-ml', 'Fanta', 'Fanta Uva', '355 ml', 'Lata importada', 5.52, 6.90, 'fanta-uva-lata-importada-355-ml.webp', '49000014242', true, 'metro,plazavea,wong'],

    ['pepsi-355-ml', 'Pepsi', 'Pepsi', '355 ml', 'Botella', 0.88, 1.00, 'pepsi-355-ml.webp', '7401005914614', false, 'makro,metro,plazavea'],
    ['pepsi-450-ml', 'Pepsi', 'Pepsi', '450 ml', 'Botella', 1.50, 2.40, 'pepsi-450-ml.webp', '7401016716153', false, 'makro,plazavea'],
    ['pepsi-750-ml', 'Pepsi', 'Pepsi', '750 ml', 'Botella', 2.02, 2.80, 'pepsi-750-ml.webp', '7751580000364', false, 'makro,metro,plazavea,wong'],
    ['pepsi-1-l', 'Pepsi', 'Pepsi', '1 L', 'Botella', 2.65, 3.50, 'pepsi-1-l.webp', '7401005914652', false, 'makro,plazavea'],
    ['pp-15l', 'Pepsi', 'Pepsi', '1.5 L', 'Botella', 3.25, 5.00, 'pepsi-1-5-l.webp', '7751912101264', false, 'makro,metro,plazavea,wong'],
    ['pepsi-2-l', 'Pepsi', 'Pepsi', '2 L', 'Botella', 4.47, 6.00, 'pepsi-2-l.webp', '7751580000883', false, 'makro,metro,plazavea'],
    ['pp-3l', 'Pepsi', 'Pepsi', '3 L', 'Botella', 7.13, 7.90, 'pepsi-3-l.webp', '7751580000968', false, 'makro,metro,plazavea,wong'],
    ['pp-lata', 'Pepsi', 'Pepsi', '355 ml', 'Lata importada', 3.60, 4.50, 'pepsi-lata-importada-355-ml.webp', '7401005904011', true, 'metro,plazavea,wong'],
    ['pepsi-black-sin-azucar-355-ml', 'Pepsi', 'Pepsi Black (sin azúcar)', '355 ml', 'Botella', 1.00, 1.50, 'pepsi-black-sin-azucar-355-ml.webp', '7401005909054', false, 'makro,metro,plazavea,wong'],
    ['pepsi-black-sin-azucar-3-l', 'Pepsi', 'Pepsi Black (sin azúcar)', '3 L', 'Botella', 6.80, 8.50, 'pepsi-black-sin-azucar-3-l.webp', '7401005909078', true, 'metro,plazavea,wong'],

    ['7up-355-ml', '7Up', '7Up', '355 ml', 'Botella', 0.80, 1.00, '7up-355-ml.webp', '7751580001040', true, 'makro,plazavea'],
    ['7up-450-ml', '7Up', '7Up', '450 ml', 'Botella', 1.60, 2.00, '7up-450-ml.webp', '7401005917370', true, 'makro,plazavea'],
    ['7up-3l', '7Up', '7Up', '3 L', 'Botella', 5.30, 6.50, '7up-3-l.webp', '7751580000982', false, 'makro,metro,plazavea,wong'],

    ['guarana-300-ml', 'Guaraná', 'Guaraná', '300 ml', 'Botella', 0.96, 1.20, 'guarana-300-ml.webp', '7753749003117', true, 'makro,metro,plazavea,wong'],
    ['gb-450', 'Guaraná', 'Guaraná', '450 ml', 'Botella', 1.40, 2.20, 'guarana-450-ml.webp', '7753749003186', false, 'makro,metro,plazavea,wong'],
    ['guarana-2-l', 'Guaraná', 'Guaraná', '2 L', 'Botella', 4.72, 5.90, 'guarana-2-l.webp', '7753749001632', true, 'makro,metro,plazavea,wong'],
    ['guarana-3-l', 'Guaraná', 'Guaraná', '3 L', 'Botella', 6.40, 7.10, 'guarana-3-l.webp', '7753749001649', false, 'makro,metro,plazavea,wong'],
    ['guarana-fresa-3-l', 'Guaraná', 'Guaraná Fresa', '3 L', 'Botella', 5.68, 7.10, 'guarana-fresa-3-l.webp', '7753749009478', true, 'makro,metro,plazavea,wong'],
    ['guarana-pina-3-l', 'Guaraná', 'Guaraná Piña', '3 L', 'Botella', 6.32, 7.90, 'guarana-pina-3-l.webp', '7753749009225', true, 'metro,wong'],
    ['guarana-pina-3-1-l', 'Guaraná', 'Guaraná Piña', '3.1 L', 'Botella', 5.68, 7.10, 'guarana-pina-3-1-l.webp', '7753749009225', true, 'makro,plazavea'],

    ['concordia-fresa-500-ml', 'Concordia', 'Concordia Fresa', '500 ml', 'Botella', 1.76, 2.20, 'concordia-fresa-500-ml.webp', '7751912000109', true, 'metro,wong'],
    ['concordia-fresa-3-l', 'Concordia', 'Concordia Fresa', '3 L', 'Botella', 4.40, 5.50, 'concordia-fresa-3-l.webp', '7751580001019', true, 'makro,metro,plazavea'],
    ['concordia-naranja-500-ml', 'Concordia', 'Concordia Naranja', '500 ml', 'Botella', 1.20, 1.50, 'concordia-naranja-500-ml.webp', '7751912000130', true, 'metro,wong'],
    ['concordia-naranja-3-l', 'Concordia', 'Concordia Naranja', '3 L', 'Botella', 4.40, 5.50, 'concordia-naranja-3-l.webp', '7401005913037', true, 'makro,metro,plazavea'],
    ['concordia-pina-355-ml', 'Concordia', 'Concordia Piña', '355 ml', 'Botella', 0.80, 1.00, 'concordia-pina-355-ml.webp', '7401005912863', true, 'makro,plazavea'],
    ['concordia-pina-450-ml', 'Concordia', 'Concordia Piña', '450 ml', 'Botella', 1.60, 2.00, 'concordia-pina-450-ml.webp', '7401005917363', true, 'makro,plazavea'],
    ['concordia-pina-3-l', 'Concordia', 'Concordia Piña', '3 L', 'Botella', 4.40, 5.50, 'concordia-pina-3-l.webp', '7751580001026', true, 'makro,metro,plazavea,wong'],

    ['crush-fresa-lata-355-ml', 'Crush', 'Crush Fresa', '355 ml', 'Lata importada', 5.52, 6.90, 'crush-fresa-lata-importada-355-ml.webp', '78000009132', true, 'metro,wong'],
    ['crush-naranja-3-l', 'Crush', 'Crush Naranja', '3 L', 'Botella', 4.72, 5.90, 'crush-naranja-3-l.webp', '7750182000567', true, 'metro,plazavea,wong'],
    ['crush-naranja-lata-355-ml', 'Crush', 'Crush Naranja', '355 ml', 'Lata importada', 5.80, 6.90, 'crush-naranja-lata-importada-355-ml.webp', '78000009118', false, 'makro,metro,wong'],
    ['crush-uva-lata-355-ml', 'Crush', 'Crush Uva', '355 ml', 'Lata importada', 5.80, 6.90, 'crush-uva-lata-importada-355-ml.webp', '78000009125', false, 'makro,metro,wong'],

    ['kola-real-1-7-l', 'Kola Real', 'Kola Real', '1.7 L', 'Botella', 3.44, 4.30, 'kola-real-1-7-l.webp', '7750670019873', true, 'metro,plazavea'],
    ['kola-real-guarana-400-ml', 'Kola Real', 'Kola Real Guaraná', '400 ml', 'Botella', 1.00, 1.20, 'kola-real-guarana-400-ml.webp', '7750670014892', false, 'makro,plazavea'],
    ['kola-real-lima-limon-3-03-l', 'Kola Real', 'Kola Real Lima limón', '3.03 L', 'Botella', 4.00, 5.00, 'kola-real-lima-limon-3-03-l.webp', '7750670016155', true, 'makro,plazavea'],
    ['kola-real-naranja-3-03-l', 'Kola Real', 'Kola Real Naranja', '3.03 L', 'Botella', 4.00, 5.00, 'kola-real-naranja-3-03-l.webp', '7750670016162', true, 'makro,plazavea'],
    ['kola-real-pina-400-ml', 'Kola Real', 'Kola Real Piña', '400 ml', 'Botella', 0.85, 1.20, 'kola-real-pina-400-ml.webp', '7750670013451', false, 'makro,plazavea'],
    ['kola-real-pina-3-03-l', 'Kola Real', 'Kola Real Piña', '3.03 L', 'Botella', 4.00, 5.00, 'kola-real-pina-3-03-l.webp', '7750670016179', true, 'makro,plazavea'],

    ['big-400', 'Big Cola', 'Big Cola', '400 ml', 'Botella', 0.85, 1.30, 'big-cola-400-ml.webp', '7750670007047', false, 'makro,metro,plazavea'],
    ['big-cola-1-035-l', 'Big Cola', 'Big Cola', '1.035 L', 'Botella', 1.90, 3.20, 'big-cola-1-035-l.webp', '7750670015042', false, 'makro,plazavea'],
    ['big-cola-1-7-l', 'Big Cola', 'Big Cola', '1.7 L', 'Botella', 3.25, 4.30, 'big-cola-1-7-l.webp', '7750670003520', false, 'makro,metro,plazavea'],
    ['big-cola-3-03-l', 'Big Cola', 'Big Cola', '3.03 L', 'Botella', 4.72, 5.90, 'big-cola-3-03-l.webp', '7750670016193', true, 'makro,metro,plazavea'],
    ['big-cola-lata-355-ml', 'Big Cola', 'Big Cola', '355 ml', 'Lata', 2.08, 2.90, 'big-cola-lata-355-ml.webp', '7750670015882', false, 'makro,metro,plazavea,wong'],

    ['oro-3-03-l', 'Oro', 'Oro', '3.03 L', 'Botella', 4.40, 5.50, 'oro-3-03-l.webp', '7750670000574', true, 'makro,metro,plazavea'],
    ['oro-vainilla-lata-355-ml', 'Oro', 'Oro Vainilla', '355 ml', 'Lata', 2.00, 2.50, 'oro-vainilla-lata-355-ml.webp', '7750670015394', true, 'makro,metro,plazavea,wong'],

    ['kola-escocesa-600-ml', 'Kola Escocesa', 'Kola Escocesa', '600 ml', 'Botella', 3.80, 4.00, 'kola-escocesa-600-ml.webp', '7751184000371', false, 'makro,metro,plazavea'],
    ['kola-escocesa-1-5-l', 'Kola Escocesa', 'Kola Escocesa', '1.5 L', 'Botella', 6.00, 7.50, 'kola-escocesa-1-5-l.webp', '7751184000210', true, 'makro,metro,plazavea'],

    ['hey-fit-black-fizz-600-ml', 'Hey Fit', 'Hey Fit Black fizz', '600 ml', 'Botella', 1.65, 2.70, 'hey-fit-black-fizz-600-ml.webp', '7750670022101', false, 'makro,metro,plazavea,wong'],
    ['hey-fit-black-fizz-1-5-l', 'Hey Fit', 'Hey Fit Black fizz', '1.5 L', 'Botella', 4.40, 5.50, 'hey-fit-black-fizz-1-5-l.webp', '7750670022316', true, 'makro,plazavea'],
    ['hey-fit-black-fizz-lata-355-ml', 'Hey Fit', 'Hey Fit Black fizz', '355 ml', 'Lata', 2.40, 3.50, 'hey-fit-black-fizz-lata-355-ml.webp', '7750670022095', false, 'makro,metro,plazavea,wong'],
    ['hey-fit-golden-fizz-600-ml', 'Hey Fit', 'Hey Fit Golden fizz', '600 ml', 'Botella', 1.65, 2.40, 'hey-fit-golden-fizz-600-ml.webp', '7750670021869', false, 'makro,metro,plazavea,wong'],
    ['hey-fit-golden-fizz-1-5-l', 'Hey Fit', 'Hey Fit Golden fizz', '1.5 L', 'Botella', 4.40, 5.50, 'hey-fit-golden-fizz-1-5-l.webp', '7750670022309', true, 'makro,metro,plazavea,wong'],
    ['hey-fit-golden-fizz-lata-355-ml', 'Hey Fit', 'Hey Fit Golden fizz', '355 ml', 'Lata', 2.40, 3.50, 'hey-fit-golden-fizz-lata-355-ml.webp', '7750670021845', false, 'makro,metro,plazavea,wong'],
    ['hey-fit-summer-breeze-600-ml', 'Hey Fit', 'Hey Fit Summer breeze', '600 ml', 'Botella', 1.67, 2.40, 'hey-fit-summer-breeze-600-ml.webp', '7750670021876', false, 'makro,metro,plazavea,wong'],
    ['hey-fit-summer-breeze-1-5-l', 'Hey Fit', 'Hey Fit Summer breeze', '1.5 L', 'Botella', 4.40, 5.50, 'hey-fit-summer-breeze-1-5-l.webp', '7750670022293', true, 'makro,plazavea'],
    ['hey-fit-summer-breeze-lata-355-ml', 'Hey Fit', 'Hey Fit Summer breeze', '355 ml', 'Lata', 2.40, 3.50, 'hey-fit-summer-breeze-lata-355-ml.webp', '7750670021821', false, 'makro,metro,plazavea,wong'],
    ['hey-fit-tango-twist-600-ml', 'Hey Fit', 'Hey Fit Tango twist', '600 ml', 'Botella', 2.25, 2.40, 'hey-fit-tango-twist-600-ml.webp', '7750670021852', false, 'makro,metro,plazavea,wong'],
    ['hey-fit-tango-twist-1-5-l', 'Hey Fit', 'Hey Fit Tango twist', '1.5 L', 'Botella', 4.40, 5.50, 'hey-fit-tango-twist-1-5-l.webp', '7750670022286', true, 'makro,metro,plazavea,wong'],
    ['hey-fit-tango-twist-lata-355-ml', 'Hey Fit', 'Hey Fit Tango twist', '355 ml', 'Lata', 3.48, 3.50, 'hey-fit-tango-twist-lata-355-ml.webp', '7750670021814', false, 'metro,plazavea,wong'],

    ['schweppes-agua-tonica-lata-310-ml', 'Schweppes', 'Schweppes Agua tónica', '310 ml', 'Lata importada', 5.52, 6.90, 'schweppes-agua-tonica-lata-importada-310-ml.webp', '7801610333167', true, 'metro,wong'],
    ['schweppes-citrus-500-ml', 'Schweppes', 'Schweppes Citrus', '500 ml', 'Botella', 2.39, 2.90, 'schweppes-citrus-500-ml.webp', '7750182002691', false, 'makro,metro,plazavea,wong'],
    ['schweppes-citrus-1-5-l', 'Schweppes', 'Schweppes Citrus', '1.5 L', 'Botella', 4.60, 6.50, 'schweppes-citrus-1-5-l.webp', '7750182002684', false, 'makro,metro,plazavea,wong'],
    ['schweppes-ginger-ale-500-ml', 'Schweppes', 'Schweppes Ginger ale', '500 ml', 'Botella', 2.39, 2.90, 'schweppes-ginger-ale-500-ml.webp', '7750182002707', false, 'makro,metro,plazavea,wong'],
    ['schweppes-ginger-ale-1-5-l', 'Schweppes', 'Schweppes Ginger ale', '1.5 L', 'Botella', 4.60, 6.50, 'schweppes-ginger-ale-1-5-l.webp', '7750182002196', false, 'makro,metro,plazavea,wong'],
    ['schweppes-ginger-ale-lata-310-ml', 'Schweppes', 'Schweppes Ginger ale', '310 ml', 'Lata importada', 5.52, 6.90, 'schweppes-ginger-ale-lata-importada-310-ml.webp', '7801610310465', true, 'metro,plazavea,wong'],

    ['evervess-ginger-ale-500-ml', 'Evervess', 'Evervess Ginger ale', '500 ml', 'Botella', 2.24, 2.80, 'evervess-ginger-ale-500-ml.webp', '7751912000352', true, 'metro,wong'],
    ['evervess-ginger-ale-1-5-l', 'Evervess', 'Evervess Ginger ale', '1.5 L', 'Botella', 5.45, 6.00, 'evervess-ginger-ale-1-5-l.webp', '7751580001101', false, 'makro,metro,plazavea,wong'],

    ['canada-dry-agua-tonica-lata-355-ml', 'Canada Dry', 'Canada Dry Agua tónica', '355 ml', 'Lata importada', 5.52, 6.90, 'canada-dry-agua-tonica-lata-importada-355-ml.webp', '78000001242', true, 'metro,wong'],
    ['canada-dry-ginger-ale-lata-355-ml', 'Canada Dry', 'Canada Dry Ginger ale', '355 ml', 'Lata importada', 5.52, 6.90, 'canada-dry-ginger-ale-lata-importada-355-ml.webp', '78000001143', true, 'metro,plazavea,wong'],

    ['dr-pepper-lata-355-ml', 'Dr Pepper', 'Dr Pepper', '355 ml', 'Lata importada', 5.44, 6.80, 'dr-pepper-lata-importada-355-ml.webp', '78000003154', true, 'metro,plazavea,wong'],

    ['sunkist-naranja-lata-355-ml', 'Sunkist', 'Sunkist Naranja', '355 ml', 'Lata importada', 5.52, 6.90, 'sunkist-naranja-lata-importada-355-ml.webp', '78000002744', true, 'metro,plazavea,wong'],

    ['britvic-ginger-ale-lata-150-ml', 'Britvic', 'Britvic Ginger ale', '150 ml', 'Lata', 4.62, 5.80, '', '', false, 'makro,plazavea'],

    ['cassinelli-champagne-1-5-l', 'Cassinelli', 'Cassinelli Champagne', '1.5 L', 'Botella', 3.29, 3.50, 'cassinelli-champagne-1-5-l.webp', '7750031106181', false, 'makro,plazavea'],
    ['cassinelli-champagne-3-l', 'Cassinelli', 'Cassinelli Champagne', '3 L', 'Botella', 5.49, 5.60, 'cassinelli-champagne-3-l.webp', '7750031000731', false, 'makro,plazavea'],
    ['cassinelli-cola-3-l', 'Cassinelli', 'Cassinelli Cola', '3 L', 'Botella', 5.49, 5.60, 'cassinelli-cola-3-l.webp', '7750031000755', false, 'makro,plazavea'],
    ['cassinelli-cola-negra-500-ml', 'Cassinelli', 'Cassinelli Cola negra', '500 ml', 'Botella', 1.29, 1.40, 'cassinelli-cola-negra-500-ml.webp', '7750031000595', false, 'makro,plazavea'],
    ['cassinelli-kola-amarilla-500-ml', 'Cassinelli', 'Cassinelli Kola amarilla', '500 ml', 'Botella', 1.29, 1.50, 'cassinelli-kola-amarilla-500-ml.webp', '7750031000601', false, 'makro,plazavea'],
    ['cassinelli-kola-amarilla-1-5-l', 'Cassinelli', 'Cassinelli Kola amarilla', '1.5 L', 'Botella', 3.29, 3.50, 'cassinelli-kola-amarilla-1-5-l.webp', '7750031101292', false, 'makro,plazavea'],
    ['cassinelli-limon-300-ml', 'Cassinelli', 'Cassinelli Limón', '300 ml', 'Botella', 0.80, 1.00, 'cassinelli-limon-300-ml.webp', '7750031000861', true, 'makro,plazavea'],
    ['cassinelli-naranja-300-ml', 'Cassinelli', 'Cassinelli Naranja', '300 ml', 'Botella', 0.80, 1.00, 'cassinelli-naranja-300-ml.webp', '7750031000472', true, 'makro,plazavea'],
    ['cassinelli-pina-500-ml', 'Cassinelli', 'Cassinelli Piña', '500 ml', 'Botella', 1.29, 1.40, 'cassinelli-pina-500-ml.webp', '7750031000625', false, 'makro,plazavea'],
    ['cassinelli-pina-1-5-l', 'Cassinelli', 'Cassinelli Piña', '1.5 L', 'Botella', 3.29, 3.40, 'cassinelli-pina-1-5-l.webp', '7750031122921', false, 'makro,plazavea'],
    ['cassinelli-pina-3-l', 'Cassinelli', 'Cassinelli Piña', '3 L', 'Botella', 5.49, 6.20, 'cassinelli-pina-3-l.webp', '7750031000786', false, 'makro,plazavea'],
    ['cassinelli-roja-500-ml', 'Cassinelli', 'Cassinelli Roja', '500 ml', 'Botella', 1.30, 1.40, 'cassinelli-roja-500-ml.webp', '7750031000588', false, 'makro,plazavea'],

    ['cuisine-co-ginger-ale-1-5-l', 'Cuisine & Co', 'Cuisine & Co Ginger ale', '1.5 L', 'Botella', 2.80, 3.50, 'cuisine-co-ginger-ale-1-5-l.webp', '2050044470718', true, 'metro,wong'],
    ['cuisine-co-ginger-ale-sin-azucar-1-5-l', 'Cuisine & Co', 'Cuisine & Co Ginger ale sin azúcar', '1.5 L', 'Botella', 2.80, 3.50, 'cuisine-co-ginger-ale-sin-azucar-1-5-l.webp', '2050044470701', true, 'metro,wong'],

    ['triple-kola-3-l', 'Triple Kola', 'Triple Kola', '3 L', 'Botella', 3.20, 4.00, 'triple-kola-3-l.webp', '7751580001002', true, 'makro,plazavea'],
  ];
  window.CASERITO_CATALOGO = L.map(([sku, brand, name, size, envase, cost, price, foto, barcode, costoEstimado, tiendas]) => ({
    sku, brand, name, size, envase, cost, price, img: I(foto), barcode, costoEstimado, tiendas: tiendas.split(','), cat: 'Gaseosas',
  }));
  window.CASERITO_MARCAS = ['Inca Kola', 'Coca-Cola', 'Sprite', 'Fanta', 'Pepsi', '7Up', 'Guaraná', 'Concordia', 'Crush', 'Kola Real', 'Big Cola', 'Oro', 'Kola Escocesa', 'Hey Fit', 'Schweppes', 'Evervess', 'Canada Dry', 'Dr Pepper', 'Sunkist', 'Britvic', 'Cassinelli', 'Cuisine & Co', 'Triple Kola'];
})();
