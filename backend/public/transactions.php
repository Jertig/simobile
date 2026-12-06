<?php

declare(strict_types=1);

require dirname(__DIR__) . '/api.php';

function transactionJson(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'date' => str_replace(' ', 'T', $row['created_at']) . 'Z',
        'total' => (float) $row['total'],
    ];
}

function transactionDetail(PDO $db, int $id): array
{
    $statement = $db->prepare('SELECT * FROM transactions WHERE id = ?');
    $statement->execute([$id]);
    $row = $statement->fetch(PDO::FETCH_ASSOC);
    if (!$row) {
        throw new ApiError('Transaksi tidak ditemukan.', 404);
    }
    $statement = $db->prepare('SELECT * FROM transaction_items WHERE transaction_id = ? ORDER BY product_id');
    $statement->execute([$id]);
    return transactionJson($row) + [
        'customer' => ['name' => $row['customer_name']],
        'items' => array_map(static fn(array $item): array => [
            'product' => [
                'id' => (int) $item['product_id'],
                'name' => $item['product_name'],
                'category' => $item['product_category'],
            ],
            'quantity' => (int) $item['quantity'],
            'price' => (float) $item['price'],
            'subtotal' => (float) $item['subtotal'],
        ], $statement->fetchAll(PDO::FETCH_ASSOC)),
    ];
}

function checkoutItems(mixed $value): array
{
    $items = is_string($value) ? json_decode($value, true) : null;
    if (!is_array($items) || !$items || count($items) > 100 || array_keys($items) !== range(0, count($items) - 1)) {
        throw new ApiError('Keranjang harus berisi 1 sampai 100 produk.', 422);
    }
    $itemsById = [];
    foreach ($items as $item) {
        $id = intField($item['productId'] ?? null, 'ID produk');
        if (isset($itemsById[$id])) {
            throw new ApiError('Produk ganda di keranjang.', 422);
        }
        $itemsById[$id] = [
            'quantity' => intField($item['quantity'] ?? null, 'Jumlah', 1, 1_000_000),
            'expectedPrice' => priceCents(priceField($item['expectedPrice'] ?? null, 'Harga keranjang')),
        ];
    }
    ksort($itemsById, SORT_NUMERIC);
    return $itemsById;
}

function checkout(PDO $db, string $key, array $items): array
{
    $hash = hash('sha256', json_encode($items, JSON_THROW_ON_ERROR));
    $db->beginTransaction();

    try {
        $reserve = $db->prepare('INSERT INTO transactions (request_key, request_hash) VALUES (?, ?)');
        try {
            $reserve->execute([$key, $hash]);
        } catch (PDOException $error) {
            if (($error->errorInfo[1] ?? null) !== 1062) {
                throw $error;
            }
            $db->rollBack();
            $lookup = $db->prepare('SELECT id, request_hash FROM transactions WHERE request_key = ?');
            $lookup->execute([$key]);
            $existing = $lookup->fetch(PDO::FETCH_ASSOC);
            if (!$existing || $existing['request_hash'] !== $hash) {
                throw new ApiError('Kode checkout sudah dipakai untuk keranjang lain.', 409);
            }
            return [transactionDetail($db, (int) $existing['id']), 200];
        }
        $id = (int) $db->lastInsertId();
        $lookup = $db->prepare('SELECT name, category, selling_price, stock FROM products WHERE id = ? FOR UPDATE');
        $deduct = $db->prepare('UPDATE products SET stock = stock - ?, version = version + 1 WHERE id = ?');
        $insert = $db->prepare('INSERT INTO transaction_items (transaction_id, product_id, product_name, product_category, quantity, price, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $total = 0;

        foreach ($items as $productId => $item) {
            $lookup->execute([$productId]);
            $product = $lookup->fetch(PDO::FETCH_ASSOC);
            if (!$product) {
                throw new ApiError('Salah satu produk sudah dihapus. Periksa keranjang.', 409);
            }
            if ($product['stock'] < $item['quantity']) {
                throw new ApiError('Stok tidak cukup untuk ' . $product['name'] . '.', 409);
            }
            $cents = priceCents($product['selling_price']);
            if ($cents !== $item['expectedPrice']) {
                throw new ApiError('Harga ' . $product['name'] . ' berubah. Periksa total terbaru.', 409);
            }
            $subtotal = $cents * $item['quantity'];
            $total += $subtotal;
            if ($total > 9_999_999_999_999_999) {
                throw new ApiError('Total transaksi melebihi batas.', 422);
            }
            $insert->execute([$id, $productId, $product['name'], $product['category'], $item['quantity'], $product['selling_price'], centsAsDecimal($subtotal)]);
            $deduct->execute([$item['quantity'], $productId]);
        }
        $db->prepare('UPDATE transactions SET total = ? WHERE id = ?')->execute([centsAsDecimal($total), $id]);
        $detail = transactionDetail($db, $id);
        $db->commit();
        return [$detail, 201];
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        throw $error;
    }
}

serve(function (PDO $db, string $method): void {
    if ($method === 'POST') {
        $fields = formData();
        $key = $fields['requestKey'] ?? '';
        if (!is_string($key) || !preg_match('/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/D', $key)) {
            throw new ApiError('Kode checkout tidak valid.', 422);
        }
        [$transaction, $status] = checkout($db, $key, checkoutItems($fields['items'] ?? null));
        jsonResponse($transaction, $status);
        return;
    }
    if (isset($_GET['id'])) {
        jsonResponse(transactionDetail($db, intField($_GET['id'], 'ID transaksi')));
        return;
    }
    $rows = $db->query('SELECT id, created_at, total FROM transactions ORDER BY id DESC')->fetchAll(PDO::FETCH_ASSOC);
    jsonResponse(array_map('transactionJson', $rows));
}, ['GET', 'POST']);
