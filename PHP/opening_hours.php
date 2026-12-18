<?php
require_once 'session_config.php';

$config = parse_ini_file(__DIR__ . '/../.env', false, INI_SCANNER_RAW);
if ($config === false) {
    error_log('opening_hours.php: Failed to parse .env file');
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
    error_log('opening_hours.php: Database settings are missing from .env');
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

$dropOffCap    = filter_var($input['drop_off_cap'] ?? null, FILTER_VALIDATE_INT);
$collectionCap = filter_var($input['collection_cap'] ?? null, FILTER_VALIDATE_INT);
$daysInput     = $input['days'] ?? null;

if ($dropOffCap === false || $dropOffCap < 1 || $collectionCap === false || $collectionCap < 1) {
    http_response_code(422);
    echo json_encode([
        'success' => false,
        'message' => 'Drop-off and collection capacities must be whole numbers of at least 1.',
    ]);
    exit;
}

$validDays = [
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
    'sunday',
];

if (! is_array($daysInput) || count($daysInput) !== 7) {
    http_response_code(422);
    echo json_encode(['success' => false, 'message' => 'All 7 days of the week are required.']);
    exit;
}

$normalizedDays = [];
foreach ($daysInput as $day) {
    if (! is_array($day)) {
        http_response_code(422);
        echo json_encode(['success' => false, 'message' => 'Invalid day entry.']);
        exit;
    }

    $dayKey = strtolower(trim((string) ($day['day_of_week'] ?? '')));
    if (! in_array($dayKey, $validDays, true) || isset($normalizedDays[$dayKey])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'message' => 'Invalid or duplicate day_of_week value.']);
        exit;
    }

    $openRaw  = $day['open_time'] ?? null;
    $closeRaw = $day['close_time'] ?? null;

    $hasOpen  = $openRaw !== null && $openRaw !== '';
    $hasClose = $closeRaw !== null && $closeRaw !== '';

    if ($hasOpen !== $hasClose) {
        http_response_code(422);
        echo json_encode([
            'success' => false,
            'message' => ucfirst($dayKey) . ' must have both open_time and close_time, or both null.',
        ]);
        exit;
    }

    $openTime  = null;
    $closeTime = null;

    if ($hasOpen && $hasClose) {
        $openDt = DateTimeImmutable::createFromFormat('H:i', (string) $openRaw) // Create an object from the provided time string in 'H:i' format.
            ?: DateTimeImmutable::createFromFormat('H:i:s', (string) $openRaw);
        $closeDt = DateTimeImmutable::createFromFormat('H:i', (string) $closeRaw)
            ?: DateTimeImmutable::createFromFormat('H:i:s', (string) $closeRaw);

        if (! $openDt || ! $closeDt) {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => "Invalid time format for {$dayKey}."]);
            exit;
        }

        if ($closeDt <= $openDt) {
            http_response_code(422);
            echo json_encode(['success' => false, 'message' => ucfirst($dayKey) . ' closing time must be after opening time.']);
            exit;
        }

        $openTime  = $openDt->format('H:i:s');
        $closeTime = $closeDt->format('H:i:s');
    }

    $normalizedDays[$dayKey] = [ // Holds an array of opening and closing times per day.
        'open_time'  => $openTime,
        'close_time' => $closeTime,
    ];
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

    $nowStr = (new DateTimeImmutable('now'))->format('Y-m-d H:i:s'); // Gets the current date and time.

    $pdo->beginTransaction();

    $upsertHoursSql = '
        INSERT INTO opening_hours (
            day_of_week, open_time, close_time, drop_off_cap, collection_cap, created_at, updated_at
        ) VALUES (
            :day_of_week, :open_time, :close_time, :drop_off_cap, :collection_cap, :created_at, :updated_at
        )
        ON DUPLICATE KEY UPDATE
            open_time = VALUES(open_time),
            close_time = VALUES(close_time),
            drop_off_cap = VALUES(drop_off_cap),
            collection_cap = VALUES(collection_cap),
            updated_at = VALUES(updated_at)
    ';
    $hoursStmt = $pdo->prepare($upsertHoursSql);

    foreach ($normalizedDays as $dayKey => $times) {
        $hoursStmt->execute([
            ':day_of_week'    => $dayKey,
            ':open_time'      => $times['open_time'],
            ':close_time'     => $times['close_time'],
            ':drop_off_cap'   => $dropOffCap,
            ':collection_cap' => $collectionCap,
            ':created_at'     => $nowStr,
            ':updated_at'     => $nowStr,
        ]);
    }

    $startDate = new DateTimeImmutable('today');
    $endDate   = $startDate->modify('+1 month');
    $interval  = new DateInterval('PT30M');

    $insertSlotSql = '
        INSERT IGNORE INTO booking_slots (
            slot_date, start_time, end_time, drop_off_cap, collection_cap,
            drop_off_booked, collection_booked, created_at, updated_at
        ) VALUES (
            :slot_date, :start_time, :end_time, :drop_off_cap, :collection_cap,
            0, 0, :created_at, :updated_at
        )
    ';
    $slotStmt = $pdo->prepare($insertSlotSql);

    // Optional: update caps on existing unbooked slots in the window
    $updateUnbookedCapsSql = '
        UPDATE booking_slots
        SET drop_off_cap = :drop_off_cap,
            collection_cap = :collection_cap,
            updated_at = :updated_at
        WHERE slot_date BETWEEN :start_date AND :end_date
          AND drop_off_booked = 0
          AND collection_booked = 0
    ';
    $updateCapsStmt = $pdo->prepare($updateUnbookedCapsSql);
    $updateCapsStmt->execute([
        ':drop_off_cap'   => $dropOffCap,
        ':collection_cap' => $collectionCap,
        ':updated_at'     => $nowStr,
        ':start_date'     => $startDate->format('Y-m-d'),
        ':end_date'       => $endDate->format('Y-m-d'),
    ]);

    $slotsCreated = 0;

    for ($date = $startDate; $date <= $endDate; $date = $date->modify('+1 day')) {
        $dayKey = strtolower($date->format('l'));
        $dayCfg = $normalizedDays[$dayKey];

        if ($dayCfg['open_time'] === null || $dayCfg['close_time'] === null) {
            continue;
        }

        $slotStart = DateTimeImmutable::createFromFormat(
            'Y-m-d H:i:s',
            $date->format('Y-m-d') . ' ' . $dayCfg['open_time']
        );
        $dayClose = DateTimeImmutable::createFromFormat(
            'Y-m-d H:i:s',
            $date->format('Y-m-d') . ' ' . $dayCfg['close_time']
        );

        while ($slotStart->add($interval) <= $dayClose) {
            $slotEnd = $slotStart->add($interval);

            $slotStmt->execute([
                ':slot_date'      => $date->format('Y-m-d'),
                ':start_time'     => $slotStart->format('H:i:s'),
                ':end_time'       => $slotEnd->format('H:i:s'),
                ':drop_off_cap'   => $dropOffCap,
                ':collection_cap' => $collectionCap,
                ':created_at'     => $nowStr,
                ':updated_at'     => $nowStr,
            ]);

            $slotsCreated += $slotStmt->rowCount();
            $slotStart     = $slotEnd;
        }
    }

    $pdo->commit();

    echo json_encode([
        'success'       => true,
        'message'       => 'Opening hours saved and 30-minute booking slots generated.',
        'window_start'  => $startDate->format('Y-m-d'),
        'window_end'    => $endDate->format('Y-m-d'),
        'slots_created' => $slotsCreated,
    ]);
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    file_put_contents(__DIR__ . '/error_log.txt', $e->getMessage() . PHP_EOL, FILE_APPEND);
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'An error occurred while saving opening hours.',
    ]);
}
