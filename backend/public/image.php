<?php

declare(strict_types=1);

require dirname(__DIR__) . '/api.php';

serve(function (PDO $db): void {
    $filename = $_GET['file'] ?? '';
    if (!is_string($filename) || !preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/D', $filename)) {
        throw new ApiError('Foto tidak ditemukan.', 404);
    }
    $statement = $db->prepare('SELECT mime, image_data FROM product_images WHERE filename = ?');
    $statement->execute([$filename]);
    $image = $statement->fetch(PDO::FETCH_ASSOC);
    if (!$image) {
        throw new ApiError('Foto tidak ditemukan.', 404);
    }
    header('Content-Type: ' . $image['mime']);
    header('Content-Length: ' . strlen($image['image_data']));
    echo $image['image_data'];
}, ['GET']);
