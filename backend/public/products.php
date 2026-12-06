<?php

declare(strict_types=1);

require dirname(__DIR__) . '/api.php';

function productJson(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'name' => $row['name'],
        'category' => $row['category'],
        'purchasePrice' => (float) $row['purchase_price'],
        'sellingPrice' => (float) $row['selling_price'],
        'stock' => (int) $row['stock'],
        'imageUrl' => $row['image_url'],
        'imageFile' => $row['filename'],
        'version' => (int) $row['version'],
    ];
}

function productRow(PDO $db, int $id): array
{
    $statement = $db->prepare('SELECT p.*, i.filename FROM products p LEFT JOIN product_images i ON i.product_id = p.id WHERE p.id = ?');
    $statement->execute([$id]);
    $row = $statement->fetch(PDO::FETCH_ASSOC);
    if (!$row) {
        throw new ApiError('Produk tidak ditemukan.', 404);
    }
    return $row;
}

function photoData(string $base64): ?array
{
    if ($base64 === '') {
        return null;
    }
    if (strlen($base64) > 4_194_304) {
        throw new ApiError('Foto maksimal 3 MB.', 413);
    }
    $bytes = base64_decode($base64, true);
    $info = $bytes === false ? false : @getimagesizefromstring($bytes);
    $mime = $info['mime'] ?? '';
    $extensions = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    if (!isset($extensions[$mime]) || $info[0] > 5000 || $info[1] > 5000
        || (new finfo(FILEINFO_MIME_TYPE))->buffer($bytes) !== $mime) {
        throw new ApiError('Gunakan foto JPEG, PNG, atau WebP dengan dimensi maksimal 5000 piksel.', 422);
    }
    return [bin2hex(random_bytes(16)) . '.' . $extensions[$mime], $mime, $bytes];
}

serve(function (PDO $db, string $method): void {
    if ($method === 'GET') {
        if (isset($_GET['id'])) {
            jsonResponse(productJson(productRow($db, intField($_GET['id'], 'ID produk'))));
        } else {
            $rows = $db->query('SELECT p.*, i.filename FROM products p LEFT JOIN product_images i ON i.product_id = p.id ORDER BY p.id')->fetchAll(PDO::FETCH_ASSOC);
            jsonResponse(array_map('productJson', $rows));
        }
        return;
    }

    $id = $method === 'POST' ? null : intField($_GET['id'] ?? null, 'ID produk');
    $fields = formData();
    $version = $id === null ? 0 : intField($fields['version'] ?? null, 'Versi produk');
    if ($method === 'DELETE') {
        $statement = $db->prepare('DELETE FROM products WHERE id = ? AND version = ?');
        $statement->execute([$id, $version]);
        if ($statement->rowCount() === 0) {
            productRow($db, $id);
            throw new ApiError('Produk sudah berubah. Muat ulang sebelum menghapus.', 409);
        }
        jsonResponse(['id' => $id]);
        return;
    }

    $imageUrl = textField($fields['imageUrl'] ?? '', 'URL gambar', 500);
    if ($imageUrl !== '' && (!filter_var($imageUrl, FILTER_VALIDATE_URL)
        || !in_array(parse_url($imageUrl, PHP_URL_SCHEME), ['http', 'https'], true))) {
        throw new ApiError('URL gambar harus menggunakan HTTP atau HTTPS.', 422);
    }
    $photo = $fields['photoBase64'] ?? '';
    if (!is_string($photo)) {
        throw new ApiError('Format foto tidak valid.', 422);
    }
    $photo = photoData($photo);
    $values = [
        textField($fields['name'] ?? null, 'Nama produk', 120, true),
        textField($fields['category'] ?? '', 'Kategori', 80),
        priceField($fields['purchasePrice'] ?? null, 'Harga beli'),
        priceField($fields['sellingPrice'] ?? null, 'Harga jual'),
        intField($fields['stock'] ?? null, 'Stok', 0, 1_000_000),
        $imageUrl,
    ];

    $db->beginTransaction();
    try {
        if ($id === null) {
            $statement = $db->prepare('INSERT INTO products (name, category, purchase_price, selling_price, stock, image_url) VALUES (?, ?, ?, ?, ?, ?)');
            $statement->execute($values);
            $id = (int) $db->lastInsertId();
        } else {
            $statement = $db->prepare('UPDATE products SET name = ?, category = ?, purchase_price = ?, selling_price = ?, stock = ?, image_url = ?, version = version + 1 WHERE id = ? AND version = ?');
            $statement->execute([...$values, $id, $version]);
            if ($statement->rowCount() === 0) {
                productRow($db, $id);
                throw new ApiError('Produk sudah berubah. Muat ulang sebelum menyimpan.', 409);
            }
        }
        if ($photo !== null || ($fields['removePhoto'] ?? '') === 'true') {
            $db->prepare('DELETE FROM product_images WHERE product_id = ?')->execute([$id]);
        }
        if ($photo !== null) {
            [$filename, $mime, $bytes] = $photo;
            $statement = $db->prepare('INSERT INTO product_images (filename, mime, image_data, product_id) VALUES (?, ?, ?, ?)');
            $statement->execute([$filename, $mime, $bytes, $id]);
        }
        $product = productJson(productRow($db, $id));
        $db->commit();
    } catch (Throwable $error) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        throw $error;
    }
    jsonResponse($product, $method === 'POST' ? 201 : 200);
}, ['GET', 'POST', 'PUT', 'DELETE']);
