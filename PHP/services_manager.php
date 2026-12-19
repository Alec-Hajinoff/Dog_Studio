<?php
require_once 'session_config.php';

$config = parse_ini_file(__DIR__ . '/../.env', false, INI_SCANNER_RAW);
if ($config === false) {
    error_log('services_manager.php: Failed to parse .env file');
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server configuration error']);
    exit;
}

$allowed_origins = [
    'http://localhost:5173',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? null;

if ($origin !== null && in_array($origin, $allowed_origins, true)) {
    header("Access-Control-Allow-Origin: $origin");
} elseif ($origin === null) {
    // Allow same-origin and direct requests.
} else {
    header('HTTP/1.1 403 Forbidden');
    exit;
}

header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed']);
    exit;
}

if (empty($_SESSION['id']) || ($_SESSION['role'] ?? '') !== 'admin') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Admin access required']);
    exit;
}

$dbHost     = $config['DB_HOST'] ?? '';
$dbName     = $config['DB_NAME'] ?? '';
$dbUser     = $config['DB_USER'] ?? '';
$dbPassword = $config['DB_PASSWORD'] ?? '';

if ($dbHost === '' || $dbName === '' || $dbUser === '') {
    error_log('services_manager.php: Database settings are missing from .env');
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server configuration error']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
if (! is_array($input)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid JSON payload']);
    exit;
}

$requiredKeys = [
    'service_title',
    'description',
    'price',
    'duration_minutes',
    'capacity_per_day',
];

foreach ($requiredKeys as $key) {
    if (! array_key_exists($key, $input)) {
        http_response_code(422);
        echo json_encode([
            'success' => false,
            'message' => 'All service fields are required.',
        ]);
        exit;
    }
}

$serviceTitle = trim((string) $input['service_title']);
$description  = trim((string) $input['description']);

if ($serviceTitle === '' || mb_strlen($serviceTitle) > 255) {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'message' => 'Service title is required and must be 255 characters or fewer.',
    ]);
    exit;
}

if ($description === '') {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'message' => 'Description is required.',
    ]);
    exit;
}

$rawPrice = $input['price'];
if ($rawPrice === '' || $rawPrice === null || is_bool($rawPrice) || ! is_numeric($rawPrice)) {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'message' => 'Price must be a valid non-negative number.',
    ]);
    exit;
}

$priceFloat = (float) $rawPrice;
if (! is_finite($priceFloat) || $priceFloat < 0 || $priceFloat > 99999999.99) {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'message' => 'Price must be between 0.00 and 99999999.99.',
    ]);
    exit;
}

$priceFormatted = number_format($priceFloat, 2, '.', '');

$durationMinutes = filter_var($input['duration_minutes'], FILTER_VALIDATE_INT);
if ($durationMinutes === false || $durationMinutes < 1) {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'message' => 'Duration must be a whole number of minutes greater than 0.',
    ]);
    exit;
}

$capacityPerDay = filter_var($input['capacity_per_day'], FILTER_VALIDATE_INT);
if ($capacityPerDay === false || $capacityPerDay < 1) {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'message' => 'Capacity per day must be a whole number greater than 0.',
    ]);
    exit;
}

try {
    $pdo = new PDO(
        "mysql:host={$dbHost};dbname={$dbName};charset=utf8mb4",
        $dbUser,
        $dbPassword,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );

    $nowStr = (new DateTimeImmutable('now'))->format('Y-m-d H:i:s');

    $sql = '
        INSERT INTO services (
            service_title,
            description,
            price,
            duration_minutes,
            capacity_per_day,
            status,
            created_at,
            updated_at
        ) VALUES (
            :service_title,
            :description,
            :price,
            :duration_minutes,
            :capacity_per_day,
            :status,
            :created_at,
            :updated_at
        )
    ';

    $stmt = $pdo->prepare($sql);
    $stmt->execute([
        ':service_title'    => $serviceTitle,
        ':description'      => $description,
        ':price'            => $priceFormatted,
        ':duration_minutes' => $durationMinutes,
        ':capacity_per_day' => $capacityPerDay,
        ':status'           => 'active',
        ':created_at'       => $nowStr,
        ':updated_at'       => $nowStr,
    ]);

    http_response_code(201);
    echo json_encode([
        'success' => true,
        'message' => 'Service saved successfully.',
    ]);
} catch (PDOException $e) {
    file_put_contents(__DIR__ . '/error_log.txt', $e->getMessage() . PHP_EOL, FILE_APPEND);
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'An error occurred while saving the service.',
    ]);
}
