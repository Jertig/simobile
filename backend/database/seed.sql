-- Run once when creating the database.
INSERT INTO products (id, name, category, purchase_price, selling_price, stock) VALUES
(1, 'Beras 5 kg', 'Sembako', 62000, 68000, 20),
(2, 'Gula Pasir 1 kg', 'Sembako', 15000, 18000, 35),
(3, 'Minyak Goreng 1 liter', 'Sembako', 16000, 19000, 0),
(4, 'Tepung Terigu 1 kg', 'Sembako', 11000, 14000, 12),
(5, 'Mie Instan Goreng', 'Makanan', 2500, 3500, 80),
(6, 'Air Mineral 600 ml', 'Minuman', 2000, 3500, 48),
(7, 'Teh Celup 25 kantong', 'Minuman', 6500, 8500, 15),
(8, 'Kopi Sachet', 'Minuman', 1000, 1500, 60),
(9, 'Sabun Mandi', 'Perawatan', 3000, 4500, 5),
(10, 'Pasta Gigi 120 g', 'Perawatan', 8500, 11000, 0);
