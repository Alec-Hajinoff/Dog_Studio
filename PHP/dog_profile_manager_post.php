<?php
require_once __DIR__ . '/session_config.php';

header('Content-Type: application/json; charset=utf-8');

function respond(int $statusCode, array $body): void
{
    http_response_code($statusCode);
    echo json_encode($body);
    exit;
}

function uploadedFile(array $files, string $key, array $allowedMimeTypes, int $maxBytes): ?array
{
    if (! isset($files[$key]) || $files[$key]['error'] === UPLOAD_ERR_NO_FILE) {
        return null;
    }

    $file = $files[$key];
    if ($file['error'] !== UPLOAD_ERR_OK || ! is_uploaded_file($file['tmp_name'])) {
        throw new RuntimeException('A file upload failed.');
    }

    if ($file['size'] <= 0 || $file['size'] > $maxBytes) {
        throw new RuntimeException('An uploaded file is empty or exceeds the allowed size.');
    }

    $mimeType = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    if (! in_array($mimeType, $allowedMimeTypes, true)) {
        throw new RuntimeException('An uploaded file has an unsupported file type.');
    }

    return $file;
}

function saveUpload(?array $file, string $configuredDirectory, array $extensionsByMime): ?string
{
    if ($file === null) {
        return null;
    }

    $mimeType  = (new finfo(FILEINFO_MIME_TYPE))->file($file['tmp_name']);
    $extension = $extensionsByMime[$mimeType] ?? null;
    if ($extension === null) {
        throw new RuntimeException('Unsupported uploaded file type.');
    }

    $directory = __DIR__ . '/../' . trim($configuredDirectory, '/\\');
    if (! is_dir($directory) && ! mkdir($directory, 0755, true) && ! is_dir($directory)) {
        throw new RuntimeException('Unable to prepare the upload directory.');
    }

    $filename    = bin2hex(random_bytes(16)) . '.' . $extension;
    $destination = $directory . DIRECTORY_SEPARATOR . $filename;
    if (! move_uploaded_file($file['tmp_name'], $destination)) {
        throw new RuntimeException('Unable to save an uploaded file.');
    }

    return rtrim(str_replace('\\', '/', $configuredDirectory), '/') . '/' . $filename;
}

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(405, ['status' => 'error', 'message' => 'POST is required.']);
}

$origin         = $_SERVER['HTTP_ORIGIN'] ?? null;
$allowedOrigins = ['http://localhost:5173'];
if ($origin !== null && ! in_array($origin, $allowedOrigins, true)) {
    respond(403, ['status' => 'error', 'message' => 'Origin is not allowed.']);
}
if ($origin !== null) {
    header("Access-Control-Allow-Origin: $origin");
}
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

$userId   = (int) ($_SESSION['id'] ?? 0);
$userRole = strtolower(trim((string) ($_SESSION['role'] ?? '')));
if ($userId <= 0 || ! in_array($userRole, ['customer', 'client'], true)) {
    respond(401, ['status' => 'error', 'message' => 'A customer login is required.']);
}

$config = parse_ini_file(__DIR__ . '/../.env', false, INI_SCANNER_RAW);
if ($config === false) {
    error_log('dog_profile_manager_post.php: Failed to parse .env');
    respond(500, ['status' => 'error', 'message' => 'Server configuration error.']);
}

$requiredConfig = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DOG_IMAGES_DIR', 'VACCINATION_FILES_DIR'];
foreach ($requiredConfig as $key) {
    if (empty($config[$key])) {
        error_log('dog_profile_manager_post.php: Missing ' . $key . ' in .env');
        respond(500, ['status' => 'error', 'message' => 'Server configuration error.']);
    }
}

$name            = trim((string) ($_POST['name'] ?? ''));
$breed           = trim((string) ($_POST['breed'] ?? ''));
$size            = trim((string) ($_POST['size'] ?? ''));
$sex             = trim((string) ($_POST['sex'] ?? ''));
$coatType        = trim((string) ($_POST['coat_type'] ?? ''));
$weightRaw       = trim((string) ($_POST['weight_kg'] ?? ''));
$dateOfBirth     = trim((string) ($_POST['date_of_birth'] ?? ''));
$temperamentNote = trim((string) ($_POST['temperament_note'] ?? ''));
$careNotes       = trim((string) ($_POST['care_notes'] ?? ''));

if ($name === '' || mb_strlen($name) > 100 || $breed === '' || mb_strlen($breed) > 120) {
    respond(422, ['status' => 'error', 'message' => 'Enter a dog name and breed within the allowed lengths.']);
}
if (! in_array($size, ['XS', 'Small', 'Medium', 'Large', 'Giant'], true)) {
    respond(422, ['status' => 'error', 'message' => 'Select a valid size.']);
}
if (! in_array($sex, ['Male', 'Female'], true)) {
    respond(422, ['status' => 'error', 'message' => 'Select a valid sex.']);
}
if (! in_array($coatType, ['Short', 'Double Coat', 'Curly', 'Long', 'Wire', 'Hairless', 'Mixed', 'Other'], true)) {
    respond(422, ['status' => 'error', 'message' => 'Select a valid coat type.']);
}
if ($weightRaw !== '' && (! is_numeric($weightRaw) || (float) $weightRaw < 0 || (float) $weightRaw > 999.99)) {
    respond(422, ['status' => 'error', 'message' => 'Enter a valid weight in kilograms.']);
}
if ($dateOfBirth !== '' && ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateOfBirth)) {
    respond(422, ['status' => 'error', 'message' => 'Enter a valid date of birth.']);
}
if (mb_strlen($temperamentNote) > 255) {
    respond(422, ['status' => 'error', 'message' => 'Temperament notes must be 255 characters or fewer.']);
}

try {
    $vaccinations = json_decode((string) ($_POST['vaccinations'] ?? '[]'), true, 512, JSON_THROW_ON_ERROR);
    $tagIds       = json_decode((string) ($_POST['temperament_tag_ids'] ?? '[]'), true, 512, JSON_THROW_ON_ERROR);
    if (! is_array($vaccinations) || count($vaccinations) > 2 || ! is_array($tagIds)) {
        throw new InvalidArgumentException('Invalid vaccination or temperament data.');
    }
} catch (Throwable $error) {
    respond(422, ['status' => 'error', 'message' => 'Vaccination or temperament data is invalid.']);
}

try {
    $dogImageFile         = uploadedFile($_FILES, 'image', ['image/jpeg', 'image/png', 'image/webp'], 2 * 1024 * 1024);
    $dogImagePath         = null;
    $vaccinationFilePaths = [];
    $savedPaths           = [];

    $pdo = new PDO(
        'mysql:host=' . $config['DB_HOST'] . ';dbname=' . $config['DB_NAME'] . ';charset=utf8mb4',
        $config['DB_USER'],
        $config['DB_PASSWORD'] ?? '',
        [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]
    );

    $pdo->beginTransaction();

    $dogImagePath = saveUpload(
        $dogImageFile,
        $config['DOG_IMAGES_DIR'],
        ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp']
    );
    if ($dogImagePath !== null) {
        $savedPaths[] = $dogImagePath;
    }

    foreach ($vaccinations as $index => $record) {
        if (! is_array($record) || trim((string) ($record['vaccine_name'] ?? '')) === '') {
            throw new InvalidArgumentException('Each vaccination record needs a vaccine name.');
        }
        if (mb_strlen(trim((string) $record['vaccine_name'])) > 100) {
            throw new InvalidArgumentException('Vaccine names must be 100 characters or fewer.');
        }

        $fileKey                      = 'vaccination_file_' . $index;
        $file                         = uploadedFile($_FILES, $fileKey, ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'], 5 * 1024 * 1024);
        $vaccinationFilePaths[$index] = saveUpload(
            $file,
            $config['VACCINATION_FILES_DIR'],
            ['application/pdf' => 'pdf', 'image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp']
        );
        if ($vaccinationFilePaths[$index] !== null) {
            $savedPaths[] = $vaccinationFilePaths[$index];
        }

    }

    $now       = date('Y-m-d H:i:s');
    $insertDog = $pdo->prepare(
        'INSERT INTO dogs (user_id, name, breed, size, weight_kg, sex, date_of_birth, coat_type, temperament_note, image_path, care_notes, is_deleted, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)'
    );
    $insertDog->execute([
        $userId,
        $name,
        $breed,
        $size,
        $weightRaw === '' ? null : $weightRaw,
        $sex,
        $dateOfBirth === '' ? null : $dateOfBirth,
        $coatType,
        $temperamentNote === '' ? null : $temperamentNote,
        $dogImagePath,
        $careNotes === '' ? null : $careNotes,
        $now,
        $now,
    ]);
    $dogId = (int) $pdo->lastInsertId();

    $insertVaccination = $pdo->prepare(
        'INSERT INTO dog_vaccinations (dog_id, vaccine_name, expiry_date, file_path, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    foreach ($vaccinations as $index => $record) {
        $expiry = trim((string) ($record['expiry_date'] ?? ''));
        if ($expiry !== '' && ! preg_match('/^\d{4}-\d{2}-\d{2}$/', $expiry)) {
            throw new InvalidArgumentException('Enter a valid vaccination expiry date.');
        }
        $insertVaccination->execute([
            $dogId,
            trim((string) $record['vaccine_name']),
            $expiry === '' ? null : $expiry,
            $vaccinationFilePaths[$index] ?? null,
            $now,
            $now,
        ]);
    }

    if (count($tagIds) > 0) {
        $selectTag = $pdo->prepare('SELECT id FROM temperament_tags WHERE id = ?');
        $insertTag = $pdo->prepare(
            'INSERT INTO dog_temperaments (dog_id, tag_id, created_at, updated_at) VALUES (?, ?, ?, ?)'
        );
        foreach (array_unique(array_map('intval', $tagIds)) as $tagId) {
            $selectTag->execute([$tagId]);
            if (! $selectTag->fetch()) {
                throw new InvalidArgumentException('A selected temperament tag is unavailable.');
            }
            $insertTag->execute([$dogId, $tagId, $now, $now]);
        }
    }

    $pdo->commit();
    respond(201, ['status' => 'success', 'message' => 'Dog profile created successfully.', 'dog_id' => $dogId]);
} catch (InvalidArgumentException $error) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    foreach (($savedPaths ?? []) as $relativePath) {
        $absolutePath = __DIR__ . '/../' . $relativePath;
        if (is_file($absolutePath)) {
            @unlink($absolutePath);
        }

    }
    respond(422, ['status' => 'error', 'message' => $error->getMessage()]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    foreach (($savedPaths ?? []) as $relativePath) {
        $absolutePath = __DIR__ . '/../' . $relativePath;
        if (is_file($absolutePath)) {
            @unlink($absolutePath);
        }

    }
    error_log('dog_profile_manager_post.php: ' . $error->getMessage());
    respond(500, ['status' => 'error', 'message' => 'Unable to save the dog profile. Please try again.']);
}
