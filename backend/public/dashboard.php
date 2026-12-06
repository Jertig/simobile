<?php

declare(strict_types=1);

require dirname(__DIR__) . '/api.php';

serve(function (PDO $db): void {
    $today = new DateTimeImmutable('today', new DateTimeZone('Asia/Jakarta'));
    $utc = new DateTimeZone('UTC');
    $dates = [
        $today->setTimezone($utc)->format('Y-m-d H:i:s'),
        $today->modify('+1 day')->setTimezone($utc)->format('Y-m-d H:i:s'),
    ];

    $db->beginTransaction();
    $summary = $db->prepare('SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS sales FROM transactions WHERE created_at >= ? AND created_at < ?');
    $summary->execute($dates);
    $row = $summary->fetch(PDO::FETCH_ASSOC);
    $best = $db->prepare('SELECT i.product_id FROM transaction_items i JOIN transactions t ON t.id = i.transaction_id WHERE t.created_at >= ? AND t.created_at < ? GROUP BY i.product_id ORDER BY SUM(i.quantity) DESC, i.product_id LIMIT 1');
    $best->execute($dates);
    $bestId = $best->fetchColumn();
    $bestName = 'Belum ada penjualan';
    if ($bestId !== false) {
        $name = $db->prepare('SELECT i.product_name FROM transaction_items i JOIN transactions t ON t.id = i.transaction_id WHERE i.product_id = ? AND t.created_at >= ? AND t.created_at < ? ORDER BY t.id DESC LIMIT 1');
        $name->execute([$bestId, ...$dates]);
        $bestName = $name->fetchColumn();
    }
    $result = [
        'productCount' => (int) $db->query('SELECT COUNT(*) FROM products')->fetchColumn(),
        'transactionCount' => (int) $row['count'],
        'salesTotal' => (float) $row['sales'],
        'bestSellingProduct' => $bestName,
    ];
    $db->commit();
    jsonResponse($result);
}, ['GET']);
