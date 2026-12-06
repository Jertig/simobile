<?php

declare(strict_types=1);

class ApiError extends RuntimeException {}

function jsonResponse(mixed $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
}

function serve(callable $handler, array $methods): void
{
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');

    try {
        $configFile = getenv('SIMOBILE_CONFIG') ?: __DIR__ . '/config.local.php';
        if (!is_file($configFile)) {
            throw new RuntimeException('Missing SIMOBILE backend configuration.');
        }
        $config = require $configFile;
        $method = $_SERVER['REQUEST_METHOD'];
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        if ($origin !== '') {
            header('Vary: Origin');
            if (!in_array($origin, $config['allowed_origins'] ?? [], true)) {
                throw new ApiError('Asal permintaan tidak diizinkan.', 403);
            }
            header('Access-Control-Allow-Origin: ' . $origin);
            header('Access-Control-Allow-Methods: ' . implode(', ', $methods));
            header('Access-Control-Allow-Headers: Content-Type');
        }
        if ($method === 'OPTIONS') {
            http_response_code(204);
            return;
        }
        if (!in_array($method, $methods, true)) {
            header('Allow: ' . implode(', ', [...$methods, 'OPTIONS']));
            throw new ApiError('Metode tidak didukung.', 405);
        }
        $database = new PDO(
            "mysql:host={$config['host']};port={$config['port']};dbname={$config['database']};charset=utf8mb4",
            $config['user'],
            $config['password'],
            [PDO::ATTR_EMULATE_PREPARES => false, PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
        );
        $database->exec("SET time_zone = '+00:00'");
        $handler($database, $method);
    } catch (ApiError $error) {
        jsonResponse(['message' => $error->getMessage()], $error->getCode());
    } catch (Throwable $error) {
        error_log('SIMOBILE API: ' . get_class($error) . ' code ' . $error->getCode());
        jsonResponse(['message' => 'Server belum bisa menyelesaikan permintaan.'], 500);
    }
}

function formData(): array
{
    if ((int) ($_SERVER['CONTENT_LENGTH'] ?? 0) > 9_000_000) {
        throw new ApiError('Ukuran permintaan terlalu besar.', 413);
    }
    if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/x-www-form-urlencoded') {
        throw new ApiError('Format formulir tidak didukung.', 415);
    }
    parse_str(file_get_contents('php://input'), $fields);
    return $fields;
}

function intField(mixed $value, string $label, int $min = 1, int $max = 2_147_483_647): int
{
    $number = is_int($value) || is_string($value)
        ? filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $max]])
        : false;
    if ($number === false) {
        throw new ApiError("$label tidak valid.", 422);
    }
    return $number;
}

function textField(mixed $value, string $label, int $limit, bool $required = false): string
{
    if (!is_string($value) || !mb_check_encoding($value, 'UTF-8')
        || mb_strlen(trim($value)) > $limit || ($required && trim($value) === '')) {
        throw new ApiError("$label tidak valid.", 422);
    }
    return trim($value);
}

function priceField(mixed $value, string $label): string
{
    if (!is_string($value) || !preg_match('/^\d{1,10}(?:\.\d{1,2})?$/D', $value) || priceCents($value) === 0) {
        throw new ApiError("$label harus positif dan maksimal dua angka desimal.", 422);
    }
    return $value;
}

function priceCents(string $value): int
{
    [$units, $fraction] = array_pad(explode('.', $value, 2), 2, '0');
    return (int) $units * 100 + (int) str_pad($fraction, 2, '0');
}

function centsAsDecimal(int $cents): string
{
    return intdiv($cents, 100) . '.' . str_pad((string) ($cents % 100), 2, '0', STR_PAD_LEFT);
}
