<?php
set_time_limit(120);
ini_set('max_execution_time', '120');

require_once __DIR__ . '/session_config.php';

header('Content-Type: application/json; charset=utf-8');

$allowed_origins = [
    'http://localhost:5173',
];

$origin = $_SERVER['HTTP_ORIGIN'] ?? null;

if ($origin !== null && in_array($origin, $allowed_origins, true)) {
    header("Access-Control-Allow-Origin: $origin");
} elseif ($origin !== null) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Origin not allowed.']);
    exit;
}

header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'POST is required.']);
    exit;
}

$config = parse_ini_file(__DIR__ . '/../.env', false, INI_SCANNER_RAW);
if ($config === false) {
    error_log('fashn_api.php: Failed to parse .env file');
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server configuration error.']);
    exit;
}

$dbHost     = $config['DB_HOST'] ?? '';
$dbName     = $config['DB_NAME'] ?? '';
$dbUser     = $config['DB_USER'] ?? '';
$dbPassword = $config['DB_PASSWORD'] ?? '';
$fashnKey   = $config['FASHN_API_KEY'] ?? '';

if ($dbHost === '' || $dbName === '' || $dbUser === '' || $fashnKey === '') {
    error_log('fashn_api.php: Missing required .env settings');
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server configuration error.']);
    exit;
}

$productId = filter_input(INPUT_POST, 'product_id', FILTER_VALIDATE_INT);
if (! $productId || $productId <= 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid product ID.']);
    exit;
}

if (! isset($_FILES['image']) || $_FILES['image']['error'] === UPLOAD_ERR_NO_FILE) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Please upload a full body image.']);
    exit;
}

$image = $_FILES['image'];
if ($image['error'] !== UPLOAD_ERR_OK) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Image upload failed.']);
    exit;
}

if ($image['size'] > 2 * 1024 * 1024) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Image must be smaller than 2 MB.']);
    exit;
}

$finfo          = new finfo(FILEINFO_MIME_TYPE);
$mimeType       = $finfo->file($image['tmp_name']);
$mimeExtensions = [
    'image/png'  => 'png',
    'image/jpeg' => 'jpg',
    'image/webp' => 'webp',
];

if (! isset($mimeExtensions[$mimeType]) || @getimagesize($image['tmp_name']) === false) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Upload a valid PNG, JPG, or WebP image.']);
    exit;
}

$uploadDirectory = __DIR__ . '/../Uploads/Product_Images';
if (! is_dir($uploadDirectory) && ! mkdir($uploadDirectory, 0755, true)) {
    error_log('fashn_api.php: Could not create upload directory');
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Image storage is unavailable.']);
    exit;
}

$userFilename   = 'tryon_in_' . bin2hex(random_bytes(16)) . '.' . $mimeExtensions[$mimeType];
$savedUserImage = $uploadDirectory . DIRECTORY_SEPARATOR . $userFilename;

if (! move_uploaded_file($image['tmp_name'], $savedUserImage)) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Could not save uploaded image.']);
    exit;
}

$userImagePath = 'Uploads/Product_Images/' . $userFilename;

function fileToDataUri(string $fullPath, string $mime): string// Converts a local image file into a Base64 data URI string so PHP can send that image inside a JSON request body to the FASHN AI.
{
    $bytes = file_get_contents($fullPath);
    if ($bytes === false) {
        throw new RuntimeException("Unable to read image file: $fullPath");
    }
    return 'data:' . $mime . ';base64,' . base64_encode($bytes);
}

function fashnRequest(string $method, string $url, string $apiKey, ?array $payload = null): array// Single reusable HTTP client helper PHP uses to talk to FASHN AI's REST API. ?array means that the $payload parameter can be either an array or null. This function sends a request to the FASHN API and returns the decoded JSON response as an associative array. : array means must return an array.
{
    $ch      = curl_init($url);
    $headers = [
        'Authorization: Bearer ' . $apiKey,
        'Content-Type: application/json',
    ];

    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST  => $method,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER     => $headers,
        CURLOPT_TIMEOUT        => 60,
    ]);

    if ($payload !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($payload));
    }

    $rawResponse = curl_exec($ch);
    $curlError   = curl_error($ch);
    $httpCode    = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($rawResponse === false || $curlError !== '') {
        throw new RuntimeException("cURL error calling FASHN API: $curlError");
    }

    $decoded = json_decode($rawResponse, true);
    if (! is_array($decoded)) {
        throw new RuntimeException("Invalid JSON from FASHN API (HTTP $httpCode): $rawResponse");
    }

    if ($httpCode < 200 || $httpCode >= 300) {
        $msg = $decoded['error']['message'] ?? $decoded['message'] ?? $rawResponse;
        throw new RuntimeException("FASHN API HTTP $httpCode: $msg");
    }

    return $decoded;
}

try {
    $pdo = new PDO(
        "mysql:host=$dbHost;dbname=$dbName;charset=utf8mb4",
        $dbUser,
        $dbPassword,
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );

    $prodStmt = $pdo->prepare('SELECT id, image_path FROM products WHERE id = :id LIMIT 1'); // Looks up the requested wedding gown in the products table using the product_id submitted from the React frontend.
    $prodStmt->execute([':id' => $productId]);
    $product = $prodStmt->fetch();

    if (! $product || empty($product['image_path'])) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Product or product image not found.']);
        exit;
    }

    $productDiskPath = __DIR__ . '/../' . ltrim($product['image_path'], '/\\');
    if (! is_file($productDiskPath)) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Product image file is missing on server.']);
        exit;
    }

    $prodMime = $finfo->file($productDiskPath) ?: 'image/jpeg'; // Determines the MIME type (such as image/jpeg or image/png) of the wedding gown image file.

    $insertStmt = $pdo->prepare( // Inserts a user's image and the product ID into the try_on table, along with a status of "starting" and timestamps for creation and update.
        'INSERT INTO try_on (product_id, user_image_path, status, created_at, updated_at)
         VALUES (:product_id, :user_image_path, :status, NOW(), NOW())'
    );
    $insertStmt->execute([
        ':product_id'      => $productId,
        ':user_image_path' => $userImagePath,
        ':status'          => 'starting',
    ]);
    $tryOnId = (int) $pdo->lastInsertId(); // Grabs the newly created row's auto-incremented primary key (id) so later UPDATE statements know which specific row to update with fashn_prediction_id, intermediate status values, and finally output_image_path.

    $runPayload = [
        'model_name' => 'tryon-v1.6',
        'inputs'     => [
            'model_image'   => fileToDataUri($savedUserImage, $mimeType),
            'garment_image' => fileToDataUri($productDiskPath, $prodMime),
        ],
    ];

    $runResponse  = fashnRequest('POST', 'https://api.fashn.ai/v1/run', $fashnKey, $runPayload);
    $predictionId = $runResponse['id'] ?? null; // Reads FASHN's job identifier from $runResponse['id'] so PHP can poll /v1/status/{id} and save fashn_prediction_id in MySQL, or sets $predictionId to null if 'id' is missing or null in the response.

    if (! $predictionId) {
        throw new RuntimeException('Missing prediction id from /v1/run response.');
    }

    $initialStatus = $runResponse['status'] ?? 'starting'; // If $runResponse['status'] exists and is not null, PHP uses its value; if 'status' is missing from $runResponse or its value is null, PHP falls back to 'starting'.
    $updateJob     = $pdo->prepare(                        // Updates the try_on row with the fashn_prediction_id and initial status returned from FASHN's /v1/run endpoint.
        'UPDATE try_on
         SET fashn_prediction_id = :pred_id, status = :status, updated_at = NOW()
         WHERE id = :id'
    );
    $updateJob->execute([
        ':pred_id' => $predictionId,
        ':status'  => $initialStatus,
        ':id'      => $tryOnId,
    ]);

    $status         = $initialStatus;
    $statusData     = [];
    $maxPolls       = 45;
    $pollCount      = 0;
    $maxWaitSeconds = 100;
    $pollDeadline   = microtime(true) + $maxWaitSeconds;

    while (
        ! in_array($status, ['completed', 'failed'], true)
        && $pollCount < $maxPolls
        && microtime(true) < $pollDeadline
    ) {
        sleep(2); // Pauses PHP execution for 2 seconds between consecutive status-polling requests to FASHN AI's.
        $pollCount++;

        $statusData = fashnRequest(
            'GET',
            'https://api.fashn.ai/v1/status/' . rawurlencode($predictionId),
            $fashnKey
        );
        $status = $statusData['status'] ?? 'processing';

        $pdo->prepare('UPDATE try_on SET status = :status, updated_at = NOW() WHERE id = :id')
            ->execute([':status' => $status, ':id' => $tryOnId]);
    }

    if ($status !== 'completed') {
        $pdo->prepare('UPDATE try_on SET status = :status, updated_at = NOW() WHERE id = :id')
            ->execute([':status' => 'failed', ':id' => $tryOnId]);

        error_log('fashn_api.php: Prediction did not complete. Status=' . $status . ' Payload=' . json_encode($statusData));
        http_response_code(502);
        echo json_encode(['success' => false, 'message' => 'Try-on generation failed or timed out.']);
        exit;
    }

    $outputUrl = $statusData['output'][0] ?? null;
    if (! is_string($outputUrl) || $outputUrl === '') {
        throw new RuntimeException('Completed prediction did not return an output image URL.');
    }

    $outCh = curl_init($outputUrl);
    curl_setopt_array($outCh, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => true,
        CURLOPT_TIMEOUT        => 60,
    ]);
    $outputBytes = curl_exec($outCh);
    $outErr      = curl_error($outCh);
    curl_close($outCh);

    if ($outputBytes === false || $outErr !== '') {
        throw new RuntimeException("Failed downloading output image: $outErr");
    }

    $outFilename = 'tryon_out_' . bin2hex(random_bytes(16)) . '.png';
    $savedOutput = $uploadDirectory . DIRECTORY_SEPARATOR . $outFilename;

    if (file_put_contents($savedOutput, $outputBytes) === false) {
        throw new RuntimeException("Failed saving output image to $savedOutput");
    }

    $outputImagePath = 'Uploads/Product_Images/' . $outFilename;

    $pdo->prepare(
        'UPDATE try_on
         SET status = :status, output_image_path = :output_path, updated_at = NOW()
         WHERE id = :id'
    )->execute([
        ':status'      => 'completed',
        ':output_path' => $outputImagePath,
        ':id'          => $tryOnId,
    ]);

    echo json_encode([
        'success'           => true,
        'try_on_id'         => $tryOnId,
        'prediction_id'     => $predictionId,
        'output_image_path' => $outputImagePath,
    ]);
} catch (Throwable $error) {
    error_log('fashn_api.php: ' . $error->getMessage());
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Unable to process try-on request.']);
}
